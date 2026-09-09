/* ============================================================================
   DADOS INICIAIS — seus números reais, agora como DADOS e não como código.
   Tudo aqui é editável pela interface; isto é apenas o ponto de partida
   usado no primeiro acesso (ou ao clicar em "restaurar dados iniciais").
   ========================================================================== */

export const VERSAO_DADOS = 3;

export const seed = {
  versao: VERSAO_DADOS,

  // Lançamentos do dia a dia — o que de fato entrou e saiu. Começa vazio:
  // o orçamento acima é o plano, isto aqui é a realidade que você registra.
  transacoes: [],

  perfil: {
    nome: 'Vitor',
    metaPatrimonial: 1_000_000,
    moeda: 'BRL',
  },

  premissas: {
    reservaMeses: 6,
    rentabilidadeAA: 11,      // rentabilidade nominal esperada da carteira
    crescimentoRendaAA: 3,    // crescimento real do aporte ao longo dos anos
    inflacaoAA: 4.5,          // usada para mostrar o valor em poder de compra de hoje
    horizonteAnos: 10,
  },

  contas: [
    { id: 'c6',     nome: 'C6 Bank · Invest',    instituicao: 'C6 Bank', tipo: 'investimento', cor: '#cba85f' },
    { id: 'picpay', nome: 'PicPay · Cofrinhos',  instituicao: 'PicPay',  tipo: 'reserva',      cor: '#43b083' },
  ],

  ativos: [
    { id: 'a1', nome: 'Cofrinho Turbinado',        contaId: 'picpay', classe: 'renda_fixa',     valor: 1001.70, indexador: 'CDI', pctIndexador: 121, rentAA: 12.7, ehReserva: false },
    { id: 'a2', nome: 'Reserva de emergência',     contaId: 'picpay', classe: 'reserva',        valor: 1000.52, indexador: 'CDI', pctIndexador: 110, rentAA: 11.6, ehReserva: true  },
    { id: 'a3', nome: 'Renda fixa C6',             contaId: 'c6',     classe: 'renda_fixa',     valor:  492.55, indexador: 'CDI', pctIndexador: 100, rentAA: 10.5, ehReserva: false },
    { id: 'a4', nome: 'Renda variável C6',         contaId: 'c6',     classe: 'renda_variavel', valor:  129.61, indexador: 'NENHUM', pctIndexador: 0, rentAA: 6.0, ehReserva: false },
    { id: 'a5', nome: 'Cofrinho do Cartão',        contaId: 'picpay', classe: 'caixa',          valor:   62.78, indexador: 'CDI', pctIndexador: 102, rentAA: 10.7, ehReserva: false },
  ],

  passivos: [
    // saldo 800 / parcela 300 => 3 parcelas restantes a partir do mês corrente.
    { id: 'p1', nome: 'Parcela do PC', saldo: 800, parcela: 300, jurosAM: 0, inicio: null, fim: '2026-11' },
  ],

  rendas: [
    { id: 'r1', nome: 'Salário DPE',    valor: 1380, inicio: null, fim: null,      obs: 'contínua' },
    { id: 'r2', nome: 'Escritório',     valor: 1267, inicio: null, fim: null,      obs: 'contínua' },
    { id: 'r3', nome: 'Renda extra',    valor: 2000, inicio: null, fim: '2026-09', obs: 'temporária — encerra em set/2026' },
  ],

  despesas: [
    { id: 'd1', nome: 'Faculdade',   valor: 1000, categoria: 'Educação',  tipo: 'fixa', inicio: null, fim: null },
    { id: 'd2', nome: 'Academia',    valor:  146, categoria: 'Saúde',     tipo: 'fixa', inicio: null, fim: null },
    { id: 'd3', nome: 'Claude Code', valor:  110, categoria: 'Trabalho',  tipo: 'fixa', inicio: null, fim: null },
    { id: 'd4', nome: 'Internet',    valor:   50, categoria: 'Moradia',   tipo: 'fixa', inicio: null, fim: null },
    { id: 'd5', nome: 'Transporte',  valor:    0, categoria: 'Transporte',tipo: 'fixa', inicio: null, fim: null, obs: 'coberto pelo VT' },
  ],

  metas: [
    { id: 'm1', nome: 'Reserva de emergência (6 meses)', alvo:     9636, acumulado: 1000.52, prazo: '2027-01', prioridade: 1, cor: 'teal' },
    { id: 'm2', nome: 'Viagem Santa Catarina',           alvo:     5000, acumulado:       0, prazo: '2026-12', prioridade: 2, cor: 'gold' },
    { id: 'm3', nome: 'Carteira de investimentos',       alvo:    10000, acumulado:  622.16, prazo: '2028-12', prioridade: 3, cor: 'green' },
    { id: 'm4', nome: 'Moto R15',                        alvo:    23000, acumulado:       0, prazo: '2028-07', prioridade: 4, cor: 'teal' },
    { id: 'm5', nome: 'Independência financeira',        alvo: 1_000_000, acumulado: 2687.16, prazo: null,     prioridade: 5, cor: 'gold' },
  ],

  // Evolução do patrimônio bruto — alimenta o gráfico da Visão Geral.
  historico: [
    { mes: '2025-10', patrimonio: 2210.00 }, { mes: '2025-11', patrimonio: 2295.00 },
    { mes: '2025-12', patrimonio: 2360.00 }, { mes: '2026-01', patrimonio: 2418.00 },
    { mes: '2026-02', patrimonio: 2470.00 }, { mes: '2026-03', patrimonio: 2512.00 },
    { mes: '2026-04', patrimonio: 2548.00 }, { mes: '2026-05', patrimonio: 2585.00 },
    { mes: '2026-06', patrimonio: 2612.00 }, { mes: '2026-07', patrimonio: 2641.00 },
    { mes: '2026-08', patrimonio: 2667.00 }, { mes: '2026-09', patrimonio: 2687.16 },
  ],
};

/** Cópia profunda — o seed nunca deve ser mutado por referência. */
export const seedClone = () => JSON.parse(JSON.stringify(seed));
