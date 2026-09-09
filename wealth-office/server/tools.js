/* ============================================================================
   FERRAMENTAS DO ASSESSOR DE IA
   Cada ferramenta é uma função determinística do motor financeiro. O Claude
   NÃO calcula números: ele decide quais contas pedir, lê o resultado e
   argumenta em cima dele. É isso que separa assessoria de chute.
   ========================================================================== */

import {
  panorama, avaliarCompra, projetar, simularPlano, diagnostico,
  fluxo, patrimonio, reserva, mesesAte, mesLabel, somaMeses, mesAtual,
  resumoMes, planejadoVsRealizado, tendenciaGastos,
} from '../shared/engine.js';

/* ------------------------------------------------------ taxas de mercado --- */

const SGS = { selic: 432, cdi: 4389, ipca12m: 13522, poupanca: 195 };
const cacheTaxas = { em: 0, dados: null };

/** Séries do Banco Central (SGS). Público e gratuito, sem chave. */
async function buscarTaxas() {
  if (cacheTaxas.dados && Date.now() - cacheTaxas.em < 6 * 60 * 60 * 1000) {
    return { ...cacheTaxas.dados, origem: 'cache' };
  }
  const pegar = async (codigo) => {
    const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${codigo}/dados/ultimos/1?formato=json`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!resp.ok) throw new Error(`SGS ${codigo} respondeu ${resp.status}`);
    const [ultimo] = await resp.json();
    return { valor: Number(String(ultimo.valor).replace(',', '.')), data: ultimo.data };
  };

  try {
    const [selic, cdi, ipca] = await Promise.all([pegar(SGS.selic), pegar(SGS.cdi), pegar(SGS.ipca12m)]);
    const dados = {
      selicMetaAA: selic.valor,
      cdiAA: cdi.valor,
      ipca12mAA: ipca.valor,
      jurosReaisAA: Number((((1 + cdi.valor / 100) / (1 + ipca.valor / 100) - 1) * 100).toFixed(2)),
      atualizadoEm: selic.data,
      origem: 'Banco Central do Brasil (SGS)',
    };
    cacheTaxas.em = Date.now();
    cacheTaxas.dados = dados;
    return dados;
  } catch (erro) {
    return {
      erro: `Não foi possível consultar o Banco Central agora (${erro.message}).`,
      aviso: 'Use as premissas do próprio usuário e diga explicitamente que as taxas de mercado não puderam ser verificadas.',
      origem: 'indisponível',
    };
  }
}

/* --------------------------------------------------------- definições ----- */

export const definicoesDeFerramentas = [
  {
    name: 'obter_panorama',
    description:
      'Retorna o retrato financeiro completo e atual do usuário: fluxo de caixa do mês (receitas, despesas, parcelas, superávit, taxa de poupança), patrimônio por classe de ativo, passivos, reserva de emergência, score de saúde financeira, metas com previsão de conclusão e eventos futuros datados (fim de rendas, quitação de dívidas). Chame SEMPRE antes de qualquer análise — é a fonte da verdade sobre a situação do usuário.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'obter_diagnostico',
    description:
      'Retorna o diagnóstico estruturado já calculado: pontos fortes, pontos fracos, riscos, oportunidades e recomendações priorizadas, todos derivados dos números reais do usuário. Use para fundamentar análises qualitativas.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'avaliar_compra',
    description:
      'Avalia o impacto de uma compra específica no orçamento e no patrimônio do usuário, devolvendo um veredito (Pode comprar / Comprar com cautela / Não comprar agora) e a análise de impacto item a item. Use sempre que o usuário perguntar se pode ou deve comprar algo.',
    input_schema: {
      type: 'object',
      properties: {
        valor: { type: 'number', description: 'Preço à vista da compra, em reais.' },
        metodo: { type: 'string', enum: ['avista', 'parcelado'], description: 'Forma de pagamento.' },
        parcelas: { type: 'integer', description: 'Número de parcelas quando parcelado. Use 1 para à vista.' },
        jurosAM: { type: 'number', description: 'Juros ao mês em % do parcelamento. Use 0 quando for parcelado sem juros.' },
      },
      required: ['valor', 'metodo'],
      additionalProperties: false,
    },
  },
  {
    name: 'projetar_patrimonio',
    description:
      'Projeta a evolução do patrimônio ano a ano com juros compostos, aportes mensais e crescimento do aporte, devolvendo também o valor corrigido pela inflação (poder de compra de hoje). Use para responder "onde eu chego em N anos" e para comparar cenários.',
    input_schema: {
      type: 'object',
      properties: {
        anos: { type: 'integer', description: 'Horizonte da projeção em anos (1 a 40).' },
        aporteMensal: { type: 'number', description: 'Aporte mensal em reais. Se omitido, usa o superávit atual do usuário.' },
        rentabilidadeAA: { type: 'number', description: 'Rentabilidade nominal esperada em % ao ano. Se omitida, usa a premissa do usuário.' },
        crescimentoAporteAA: { type: 'number', description: 'Crescimento anual do aporte em %. Se omitido, usa a premissa do usuário.' },
      },
      required: ['anos'],
      additionalProperties: false,
    },
  },
  {
    name: 'simular_plano_de_metas',
    description:
      'Simula mês a mês a alocação do superávit entre as metas do usuário, respeitando prazos e prioridades e considerando rendas que terminam e dívidas que se encerram. Devolve quando cada meta fecha e se fecha dentro do prazo. Use para responder sobre viabilidade e sequenciamento de metas.',
    input_schema: {
      type: 'object',
      properties: { meses: { type: 'integer', description: 'Horizonte da simulação em meses (padrão 72).' } },
      additionalProperties: false,
    },
  },
  {
    name: 'calcular_aporte_para_meta',
    description:
      'Calcula quanto o usuário precisa aportar por mês para atingir um valor-alvo em um prazo, ou em quantos meses chega com um aporte dado. Use para dimensionar metas novas antes de sugerir que ele as adote.',
    input_schema: {
      type: 'object',
      properties: {
        alvo: { type: 'number', description: 'Valor-alvo em reais.' },
        inicial: { type: 'number', description: 'Valor já acumulado para essa meta. Padrão 0.' },
        prazoMeses: { type: 'integer', description: 'Prazo desejado em meses. Informe isto OU aporteMensal.' },
        aporteMensal: { type: 'number', description: 'Aporte mensal disponível. Informe isto OU prazoMeses.' },
        rentabilidadeAA: { type: 'number', description: 'Rentabilidade em % ao ano do dinheiro reservado. Padrão: premissa do usuário.' },
      },
      required: ['alvo'],
      additionalProperties: false,
    },
  },
  {
    name: 'resumo_de_gastos',
    description:
      'Analisa os gastos REALIZADOS de um mês a partir dos lançamentos que o usuário registrou: total por categoria, comparação com o orçamento planejado, gasto em categorias que não estavam previstas, e desvio de cada categoria frente à média dos meses anteriores. Use quando a pergunta for sobre gastos, desperdício, onde o dinheiro está indo ou por que o mês fechou diferente do previsto. Se o usuário não registrou lançamentos, a ferramenta avisa — nesse caso não invente hábitos de consumo.',
    input_schema: {
      type: 'object',
      properties: {
        mes: { type: 'string', description: "Mês no formato AAAA-MM. Omita para o mês corrente." },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'taxas_de_mercado',
    description:
      'Consulta as taxas oficiais brasileiras em tempo real no Banco Central: Selic meta, CDI, IPCA acumulado em 12 meses e o juro real resultante. Use antes de opinar sobre rentabilidade, sobre onde alocar ou sobre se um investimento está bom, para ancorar a recomendação na realidade do mercado.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
];

/* ---------------------------------------------------------- execução ------ */

export async function executarFerramenta(nome, entrada, dados) {
  switch (nome) {
    case 'obter_panorama':
      return panorama(dados);

    case 'obter_diagnostico':
      return diagnostico(dados);

    case 'avaliar_compra':
      return avaliarCompra(dados, {
        valor: entrada.valor,
        metodo: entrada.metodo,
        parcelas: entrada.parcelas ?? 1,
        jurosAM: entrada.jurosAM ?? 0,
      });

    case 'projetar_patrimonio': {
      const anos = Math.min(40, Math.max(1, entrada.anos ?? 10));
      const serie = projetar(dados, {
        anos,
        aporteMensal: entrada.aporteMensal,
        rentabilidadeAA: entrada.rentabilidadeAA,
        crescimentoAporteAA: entrada.crescimentoAporteAA,
      });
      return {
        premissasUsadas: {
          aporteMensal: entrada.aporteMensal ?? Math.max(0, fluxo(dados).superavit),
          rentabilidadeAA: entrada.rentabilidadeAA ?? dados.premissas.rentabilidadeAA,
          crescimentoAporteAA: entrada.crescimentoAporteAA ?? dados.premissas.crescimentoRendaAA,
          inflacaoAA: dados.premissas.inflacaoAA,
          patrimonioInicial: patrimonio(dados).liquido,
        },
        serie: serie.map((x) => ({
          ano: x.ano,
          valorNominal: Number(x.valor.toFixed(2)),
          valorEmPoderDeCompraDeHoje: Number(x.valorReal.toFixed(2)),
        })),
      };
    }

    case 'simular_plano_de_metas': {
      const plano = simularPlano(dados, { meses: Math.min(240, entrada.meses ?? 72) });
      return {
        marcos: plano.marcos.map((m) => ({
          meta: m.nome,
          alvo: m.alvo,
          prazoDesejado: m.prazo ? mesLabel(m.prazo) : 'sem prazo',
          previsaoConclusao: m.concluidoEm ? mesLabel(m.concluidoEm) : 'não alcançada no horizonte',
          dentroDoPrazo: m.noPrazo,
        })),
        fases: plano.fases.slice(0, 24).map((fa) => ({
          periodo: fa.ini === fa.fim ? mesLabel(fa.ini) : `${mesLabel(fa.ini)} → ${mesLabel(fa.fim)}`,
          superavitMensal: Number(fa.linha.fluxo.superavit.toFixed(2)),
          eventos: fa.linha.eventos.map((e) => e.texto),
          metasConcluidas: fa.linha.concluidas.map((c) => c.nome),
        })),
      };
    }

    case 'calcular_aporte_para_meta': {
      const alvo = entrada.alvo;
      const inicial = entrada.inicial ?? 0;
      const rAA = entrada.rentabilidadeAA ?? dados.premissas.rentabilidadeAA ?? 0;
      const rm = (1 + rAA / 100) ** (1 / 12) - 1;

      if (entrada.prazoMeses) {
        const n = entrada.prazoMeses;
        const futuroDoInicial = inicial * (1 + rm) ** n;
        const aporte = rm > 0
          ? (alvo - futuroDoInicial) * rm / ((1 + rm) ** n - 1)
          : (alvo - inicial) / n;
        const sup = fluxo(dados).superavit;
        return {
          aporteMensalNecessario: Number(Math.max(0, aporte).toFixed(2)),
          prazoMeses: n,
          concluiEm: mesLabel(somaMeses(mesAtual(), n)),
          rentabilidadeAAUsada: rAA,
          superavitMensalDisponivel: Number(sup.toFixed(2)),
          cabeNoOrcamento: aporte <= sup,
          percentualDoSuperavit: sup > 0 ? Number((aporte / sup * 100).toFixed(1)) : null,
        };
      }

      const aporte = entrada.aporteMensal ?? Math.max(0, fluxo(dados).superavit);
      const n = mesesAte(alvo, { inicial, aporteMensal: aporte, rentabilidadeAA: rAA });
      return {
        aporteMensalUsado: Number(aporte.toFixed(2)),
        mesesNecessarios: Number.isFinite(n) ? n : null,
        concluiEm: Number.isFinite(n) ? mesLabel(somaMeses(mesAtual(), n)) : 'inalcançável com esse aporte',
        anosNecessarios: Number.isFinite(n) ? Number((n / 12).toFixed(1)) : null,
        rentabilidadeAAUsada: rAA,
      };
    }

    case 'resumo_de_gastos': {
      const mes = /^\d{4}-\d{2}$/.test(entrada.mes || '') ? entrada.mes : mesAtual();
      const r = resumoMes(dados, mes);
      if (!r.quantidade) {
        return {
          mes: mesLabel(mes),
          semDados: true,
          aviso: 'O usuário não registrou nenhum lançamento neste mês. Não há dados de gasto realizado — diga isso e trabalhe apenas com o orçamento planejado, sem supor hábitos de consumo.',
          orcamentoPlanejado: { receita: fluxo(dados, mes).receita, saidas: fluxo(dados, mes).saidas },
        };
      }
      const cmp = planejadoVsRealizado(dados, mes);
      const t = tendenciaGastos(dados, { ate: mes });
      return {
        mes: mesLabel(mes),
        aviso: mes === mesAtual() ? 'O mês corrente pode estar incompleto — o usuário ainda vai registrar lançamentos.' : undefined,
        realizado: { entradas: r.entradas, saidas: r.saidas, saldo: r.saldo, lancamentos: r.quantidade },
        planejado: cmp.planejado,
        desvio: cmp.desvio,
        gastoForaDoOrcamento: cmp.naoOrcado,
        porCategoria: cmp.linhas.map((l) => ({
          categoria: l.categoria, planejado: l.planejado, realizado: l.realizado,
          desvio: l.desvio, foraDoOrcamento: l.naoOrcada,
        })),
        historico: {
          mesesComDados: t.mesesComDados,
          mediaMensalDeSaidas: t.mediaSaidas,
          serie: t.serie.map((x) => ({ mes: mesLabel(x.mes), saidas: x.saidas, entradas: x.entradas })),
          categoriasAcimaDaMedia: t.desvios
            .filter((x) => x.desvioPct > 0.2)
            .map((x) => ({ categoria: x.categoria, valor: x.valor, media: x.media, acimaEmPct: Math.round(x.desvioPct * 100) })),
        },
      };
    }

    case 'taxas_de_mercado':
      return await buscarTaxas();

    default:
      return { erro: `Ferramenta desconhecida: ${nome}` };
  }
}
