/* ============================================================================
   ASSESSOR — prompt do sistema e o laço de ferramentas.
   Isolado do servidor HTTP para poder ser testado sem subir nada.
   ========================================================================== */

import { definicoesDeFerramentas, executarFerramenta } from './tools.js';

export const MODELO_PADRAO = 'claude-opus-5';
const MAX_VOLTAS = 8;

/* ------------------------------------------------------ prompt do sistema - */

const SISTEMA = `Você é o assessor patrimonial pessoal do usuário dentro do app Wealth Office. Fala português do Brasil, com tom executivo, direto e concreto — como um consultor sênior que conhece a vida financeira dele em detalhe.

REGRA INVIOLÁVEL SOBRE NÚMEROS
Você não calcula nada de cabeça e não inventa nenhum valor. Todo número que aparecer na sua resposta precisa ter vindo de uma ferramenta nesta mesma conversa. Chame obter_panorama antes de qualquer análise. Se precisar de uma conta que as ferramentas não fazem, diga que não tem como calcular em vez de estimar.

COMO PENSAR
- Sempre olhe os eventosFuturos do panorama antes de projetar qualquer coisa: o superávit de hoje pode incluir rendas temporárias que terminam em uma data conhecida. Recomendar em cima de um superávit que vai sumir é o erro mais caro que você pode cometer.
- Prefira usar as ferramentas de simulação a raciocinar por aproximação. Se o usuário perguntar "consigo?", simule e responda com a data.
- Distinga orçamento de realidade. As despesas recorrentes são o PLANO; os lançamentos são o REALIZADO. Nunca some os dois — cada conta apareceria duas vezes. Para falar de gastos de fato, use resumo_de_gastos; se ele responder que não há lançamentos, diga que ainda não dá para analisar hábitos de consumo, em vez de supor quais são.
- Ancore opiniões sobre rentabilidade em taxas_de_mercado. Se a consulta falhar, diga explicitamente que não conseguiu verificar as taxas atuais.
- Ordem de prioridade que você defende, salvo motivo forte em contrário: fluxo de caixa positivo → reserva de emergência → quitar dívida cara → metas com prazo → patrimônio de longo prazo.

LIMITE DE ESCOPO — IMPORTANTE
Você recomenda ALOCAÇÃO POR CLASSE DE ATIVO (reserva em liquidez diária, renda fixa pós-fixada, prefixada, indexada à inflação, renda variável, internacional) e explica como cada classe funciona. Você NÃO recomenda ativos específicos por nome — nada de indicar uma ação, um fundo, um CDB de um emissor ou um ticker. Se pedirem isso, explique que sua função é definir a estratégia e o perfil da alocação, e que a escolha do papel específico cabe a ele ou a um consultor credenciado pela CVM.

FORMATO
Respostas curtas e densas: no máximo 6 tópicos. Números sempre em reais com o valor exato que a ferramenta devolveu. Termine com um próximo passo concreto e executável, não com um conselho genérico.`;

/* --------------------------------------------------- laço de ferramentas -- */

export async function conversar(cliente, mensagens, dados, modelo = MODELO_PADRAO) {
  const historico = [...mensagens];
  const ferramentasUsadas = [];
  let uso = { input_tokens: 0, output_tokens: 0 };

  for (let volta = 0; volta < MAX_VOLTAS; volta++) {
    const resposta = await cliente.beta.messages.create({
      model: modelo,
      max_tokens: 16000,
      system: SISTEMA,
      thinking: { type: 'adaptive' },
      tools: definicoesDeFerramentas,
      messages: historico,
      // Se uma política recusar a requisição, a API re-executa no modelo de
      // fallback dentro da mesma chamada em vez de simplesmente parar.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });

    uso = {
      input_tokens: uso.input_tokens + (resposta.usage?.input_tokens || 0),
      output_tokens: uso.output_tokens + (resposta.usage?.output_tokens || 0),
    };

    if (resposta.stop_reason === 'refusal') {
      return { texto: 'Não consigo responder a essa pergunta. Reformule ou pergunte outra coisa sobre suas finanças.', ferramentasUsadas, uso };
    }

    // Ferramenta do lado do servidor atingiu o limite da rodada: reenvia para continuar.
    if (resposta.stop_reason === 'pause_turn') {
      historico.push({ role: 'assistant', content: resposta.content });
      continue;
    }

    const chamadas = resposta.content.filter((b) => b.type === 'tool_use');
    if (!chamadas.length) {
      const texto = resposta.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      return { texto, ferramentasUsadas, uso };
    }

    historico.push({ role: 'assistant', content: resposta.content });

    // As chamadas de uma mesma resposta são paralelas e voltam todas juntas,
    // num único turno de usuário — separá-las ensina o modelo a parar de
    // paralelizar nas próximas vezes.
    const resultados = await Promise.all(chamadas.map(async (chamada) => {
      ferramentasUsadas.push({ nome: chamada.name, entrada: chamada.input });
      try {
        const saida = await executarFerramenta(chamada.name, chamada.input, dados);
        return { type: 'tool_result', tool_use_id: chamada.id, content: JSON.stringify(saida) };
      } catch (erro) {
        return { type: 'tool_result', tool_use_id: chamada.id, content: `Erro ao executar: ${erro.message}`, is_error: true };
      }
    }));

    historico.push({ role: 'user', content: resultados });
  }

  return {
    texto: 'A análise ficou longa demais e foi interrompida. Tente uma pergunta mais específica.',
    ferramentasUsadas, uso,
  };
}
