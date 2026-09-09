/* ============================================================================
   CADASTROS — a definição de cada formulário e o que ele grava.
   Um lugar só para "o que é uma renda", "o que é um ativo", etc.
   ========================================================================== */

import { getDados, mutar, novoId } from './store.js';
import { abrirFormulario } from './forms.js';
import { CLASSES, CATEGORIAS } from '../../shared/engine.js';

const opcoesClasse = Object.entries(CLASSES).map(([valor, c]) => ({ valor, label: c.label }));
const opcoesConta = () => [{ valor: '', label: '— sem conta —' }, ...(getDados().contas || []).map((c) => ({ valor: c.id, label: c.nome }))];

/** Remove um item de uma coleção pelo id. */
const remover = (colecao, id) => mutar((d) => { d[colecao] = (d[colecao] || []).filter((x) => x.id !== id); });

/** Grava (cria ou atualiza) um item numa coleção. */
const gravar = (colecao, prefixo, valores) => mutar((d) => {
  d[colecao] = d[colecao] || [];
  const existente = d[colecao].find((x) => x.id === valores.id);
  if (existente) Object.assign(existente, valores);
  else d[colecao].push({ ...valores, id: valores.id || novoId(prefixo) });
});

/* ---------------------------------------------------------------- renda --- */

export function formRenda(id) {
  const item = (getDados().rendas || []).find((x) => x.id === id) || {};
  abrirFormulario({
    titulo: id ? 'Editar fonte de renda' : 'Nova fonte de renda',
    subtitulo: 'Tudo que entra todo mês: salário, pró-labore, aluguel recebido, renda extra.',
    valores: item,
    campos: [
      { chave: 'nome', label: 'Nome da fonte', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Salário, Freelas, Aluguel' },
      { chave: 'valor', label: 'Valor mensal', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'fim', label: 'Último mês em que recebe', tipo: 'mes', ajuda: 'Deixe vazio se a renda é contínua. Preencher aqui é o que permite ao app avisar quando seu superávit vai cair.' },
      { chave: 'obs', label: 'Observação', tipo: 'texto', placeholder: 'opcional' },
    ],
    aoSalvar: (v) => gravar('rendas', 'r', v),
    aoExcluir: id ? () => remover('rendas', id) : null,
  });
}

/* -------------------------------------------------------------- despesa --- */

export function formDespesa(id) {
  const item = (getDados().despesas || []).find((x) => x.id === id) || { tipo: 'fixa' };
  abrirFormulario({
    titulo: id ? 'Editar despesa' : 'Nova despesa',
    subtitulo: 'Custo recorrente que sai todo mês e não tem saldo devedor.',
    valores: item,
    campos: [
      { chave: 'nome', label: 'Nome da despesa', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Aluguel, Faculdade, Internet' },
      { chave: 'valor', label: 'Valor mensal', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'categoria', label: 'Categoria', tipo: 'texto', placeholder: 'Ex.: Moradia, Educação, Lazer' },
      { chave: 'tipo', label: 'Natureza', tipo: 'select', opcoes: [{ valor: 'fixa', label: 'Fixa — valor previsível' }, { valor: 'variavel', label: 'Variável — oscila no mês' }] },
      { chave: 'fim', label: 'Último mês da despesa', tipo: 'mes', ajuda: 'Vazio se é contínua. Ex.: um curso que termina em dezembro.' },
    ],
    aoSalvar: (v) => gravar('despesas', 'd', v),
    aoExcluir: id ? () => remover('despesas', id) : null,
  });
}

/* ---------------------------------------------------------------- ativo --- */

export function formAtivo(id) {
  const item = (getDados().ativos || []).find((x) => x.id === id) || { classe: 'renda_fixa', indexador: 'CDI', pctIndexador: 100 };
  abrirFormulario({
    titulo: id ? 'Editar ativo' : 'Novo ativo',
    subtitulo: 'Tudo que você tem: saldo em conta, investimentos, bens.',
    valores: item,
    campos: [
      { chave: 'nome', label: 'Nome do ativo', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: CDB liquidez diária, Conta corrente' },
      { chave: 'valor', label: 'Valor atual', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'classe', label: 'Classe do ativo', tipo: 'select', opcoes: opcoesClasse },
      { chave: 'contaId', label: 'Conta / instituição', tipo: 'select', opcoes: opcoesConta() },
      { chave: 'rentAA', label: 'Rentabilidade esperada ao ano', tipo: 'numero', sufixo: '% a.a.', passo: '0.1', ajuda: 'Deixe vazio para ativos sem rendimento, como saldo em conta corrente ou bens.' },
      { chave: 'indexador', label: 'Indexador', tipo: 'select', opcoes: [
        { valor: 'NENHUM', label: 'Nenhum / não se aplica' }, { valor: 'CDI', label: 'CDI' },
        { valor: 'IPCA', label: 'IPCA +' }, { valor: 'SELIC', label: 'Selic' }, { valor: 'PRE', label: 'Prefixado' },
      ] },
      { chave: 'pctIndexador', label: 'Percentual do indexador', tipo: 'numero', sufixo: '%', passo: '1', ajuda: 'Ex.: 110 para um CDB que paga 110% do CDI.' },
      { chave: 'ehReserva', label: 'Reserva', tipo: 'checkbox', textoCheck: 'Este ativo faz parte da minha reserva de emergência' },
    ],
    aoSalvar: (v) => gravar('ativos', 'a', v),
    aoExcluir: id ? () => remover('ativos', id) : null,
  });
}

/* -------------------------------------------------------------- passivo --- */

export function formPassivo(id) {
  const item = (getDados().passivos || []).find((x) => x.id === id) || { jurosAM: 0 };
  abrirFormulario({
    titulo: id ? 'Editar dívida' : 'Nova dívida',
    subtitulo: 'Dívida com saldo devedor — reduz seu patrimônio líquido até ser quitada.',
    valores: item,
    campos: [
      { chave: 'nome', label: 'Nome da dívida', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Financiamento do carro, Cartão parcelado' },
      { chave: 'saldo', label: 'Saldo devedor total', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'parcela', label: 'Parcela mensal', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'jurosAM', label: 'Juros ao mês', tipo: 'numero', sufixo: '% a.m.', passo: '0.1', ajuda: 'Zero para parcelamentos sem juros. Dívida com juros alto tem prioridade sobre quase todo investimento.' },
      { chave: 'fim', label: 'Mês da última parcela', tipo: 'mes', ajuda: 'É o que permite ao app saber quando esse dinheiro volta para o seu bolso.' },
    ],
    aoSalvar: (v) => gravar('passivos', 'p', v),
    aoExcluir: id ? () => remover('passivos', id) : null,
  });
}

/* ----------------------------------------------------------------- meta --- */

export function formMeta(id) {
  const item = (getDados().metas || []).find((x) => x.id === id) || { prioridade: 3, acumulado: 0, cor: 'teal' };
  abrirFormulario({
    titulo: id ? 'Editar meta' : 'Nova meta',
    subtitulo: 'O app distribui seu superávit entre as metas respeitando prazo e prioridade.',
    valores: item,
    campos: [
      { chave: 'nome', label: 'Nome da meta', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Viagem, Entrada do apartamento' },
      { chave: 'alvo', label: 'Valor-alvo', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'acumulado', label: 'Já acumulado', tipo: 'numero', prefixo: 'R$', min: 0 },
      { chave: 'prazo', label: 'Prazo desejado', tipo: 'mes', ajuda: 'Metas com prazo recebem o mínimo necessário para fechar na data. Deixe vazio para metas sem data.' },
      { chave: 'prioridade', label: 'Prioridade', tipo: 'select', opcoes: [
        { valor: 1, label: '1 — máxima (recebe o excedente primeiro)' }, { valor: 2, label: '2 — alta' },
        { valor: 3, label: '3 — média' }, { valor: 4, label: '4 — baixa' }, { valor: 5, label: '5 — longo prazo' },
      ] },
      { chave: 'cor', label: 'Cor', tipo: 'select', opcoes: [
        { valor: 'teal', label: 'Azul' }, { valor: 'green', label: 'Verde' }, { valor: 'gold', label: 'Dourado' },
      ] },
    ],
    aoSalvar: (v) => gravar('metas', 'm', { ...v, prioridade: Number(v.prioridade) }),
    aoExcluir: id ? () => remover('metas', id) : null,
  });
}

/* ---------------------------------------------------------------- conta --- */

export function formConta(id) {
  const item = (getDados().contas || []).find((x) => x.id === id) || { tipo: 'corrente', cor: '#43b083' };
  abrirFormulario({
    titulo: id ? 'Editar conta' : 'Nova conta',
    subtitulo: 'O saldo da conta é somado a partir dos ativos vinculados a ela.',
    valores: item,
    campos: [
      { chave: 'nome', label: 'Nome da conta', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Nubank · Conta' },
      { chave: 'instituicao', label: 'Instituição', tipo: 'texto', placeholder: 'Ex.: Nubank' },
      { chave: 'tipo', label: 'Tipo', tipo: 'select', opcoes: [
        { valor: 'corrente', label: 'Conta corrente' }, { valor: 'investimento', label: 'Investimentos' },
        { valor: 'reserva', label: 'Reserva' }, { valor: 'poupanca', label: 'Poupança' },
      ] },
      { chave: 'cor', label: 'Cor', tipo: 'select', opcoes: [
        { valor: '#43b083', label: 'Verde' }, { valor: '#52909f', label: 'Azul' }, { valor: '#cba85f', label: 'Dourado' },
        { valor: '#d9745f', label: 'Coral' }, { valor: '#7e8d87', label: 'Cinza' },
      ] },
    ],
    aoSalvar: (v) => gravar('contas', 'c', v),
    aoExcluir: id ? () => remover('contas', id) : null,
  });
}

/* ----------------------------------------------------------- lançamento --- */

const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function formTransacao(id) {
  const item = (getDados().transacoes || []).find((x) => x.id === id)
    || { data: hojeISO(), tipo: 'saida', categoria: 'Alimentação' };
  abrirFormulario({
    titulo: id ? 'Editar lançamento' : 'Novo lançamento',
    subtitulo: 'O que entrou ou saiu de fato. Isto não substitui suas despesas recorrentes — complementa.',
    valores: item,
    campos: [
      { chave: 'descricao', label: 'Descrição', tipo: 'texto', obrigatorio: true, placeholder: 'Ex.: Mercado, Uber, Almoço' },
      { chave: 'valor', label: 'Valor', tipo: 'numero', prefixo: 'R$', obrigatorio: true, min: 0 },
      { chave: 'data', label: 'Data', tipo: 'data', obrigatorio: true },
      { chave: 'tipo', label: 'Tipo', tipo: 'select', opcoes: [
        { valor: 'saida', label: 'Saída — dinheiro que saiu' },
        { valor: 'entrada', label: 'Entrada — dinheiro que entrou' },
      ] },
      { chave: 'categoria', label: 'Categoria', tipo: 'select', opcoes: CATEGORIAS.map((c) => ({ valor: c, label: c })) },
      { chave: 'contaId', label: 'Conta', tipo: 'select', opcoes: opcoesConta() },
      { chave: 'observacao', label: 'Observação', tipo: 'texto', placeholder: 'opcional' },
    ],
    aoSalvar: (v) => gravar('transacoes', 't', v),
    aoExcluir: id ? () => remover('transacoes', id) : null,
  });
}

/* ------------------------------------------------------------ premissas --- */

export function formPremissas() {
  const d = getDados();
  abrirFormulario({
    titulo: 'Premissas e perfil',
    subtitulo: 'Os parâmetros que alimentam projeções, metas e a leitura da IA.',
    valores: { ...d.premissas, nome: d.perfil?.nome, metaPatrimonial: d.perfil?.metaPatrimonial },
    campos: [
      { chave: 'nome', label: 'Seu nome', tipo: 'texto' },
      { chave: 'metaPatrimonial', label: 'Meta patrimonial de longo prazo', tipo: 'numero', prefixo: 'R$', min: 0 },
      { chave: 'reservaMeses', label: 'Meses de reserva de emergência', tipo: 'numero', sufixo: 'meses', passo: '1', min: 1, ajuda: 'Renda estável: 6 meses. Renda variável ou autônoma: 12 meses.' },
      { chave: 'rentabilidadeAA', label: 'Rentabilidade esperada da carteira', tipo: 'numero', sufixo: '% a.a.', passo: '0.5' },
      { chave: 'crescimentoRendaAA', label: 'Crescimento anual esperado do aporte', tipo: 'numero', sufixo: '% a.a.', passo: '0.5' },
      { chave: 'inflacaoAA', label: 'Inflação esperada', tipo: 'numero', sufixo: '% a.a.', passo: '0.1', ajuda: 'Usada para mostrar quanto o patrimônio projetado vale em poder de compra de hoje.' },
    ],
    aoSalvar: (v) => mutar((dd) => {
      dd.perfil = { ...dd.perfil, nome: v.nome, metaPatrimonial: v.metaPatrimonial };
      dd.premissas = {
        ...dd.premissas,
        reservaMeses: v.reservaMeses, rentabilidadeAA: v.rentabilidadeAA,
        crescimentoRendaAA: v.crescimentoRendaAA, inflacaoAA: v.inflacaoAA,
      };
    }),
  });
}

/** Roteia data-acao="edit-xxx:id" e "add-xxx" para o formulário certo. */
export const FORMULARIOS = {
  renda: formRenda, despesa: formDespesa, ativo: formAtivo,
  passivo: formPassivo, meta: formMeta, conta: formConta, transacao: formTransacao,
};
