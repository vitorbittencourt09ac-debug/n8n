/* ============================================================================
   MOTOR FINANCEIRO — funções puras, sem DOM e sem dependências.
   Usado pelo app no navegador E pelo servidor (ferramentas do assessor de IA),
   para que a interface e a IA calculem sempre a partir da mesma fonte.
   Todos os meses são strings 'AAAA-MM'.
   ========================================================================== */

export const CLASSES = {
  caixa:          { label: 'Caixa / Conta corrente', cor: '#7e8d87', liquida: true,  investida: false },
  reserva:        { label: 'Reserva de emergência',  cor: '#43b083', liquida: true,  investida: true  },
  renda_fixa:     { label: 'Renda fixa',             cor: '#52909f', liquida: true,  investida: true  },
  renda_variavel: { label: 'Renda variável',         cor: '#cba85f', liquida: false, investida: true  },
  previdencia:    { label: 'Previdência',            cor: '#6aa0b0', liquida: false, investida: true  },
  imovel:         { label: 'Imóveis e bens',         cor: '#9a7a36', liquida: false, investida: false },
  outro:          { label: 'Outros ativos',          cor: '#8a978f', liquida: false, investida: false },
};

/* Formatação pt-BR usada nos textos que o motor gera. */
const fBRL = (n) => `R$ ${Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fNum = (n, casas = 1) => Number(n || 0).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

/* ---------------------------------------------------------------- datas --- */

export const mesAtual = (hoje = new Date()) =>
  `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;

export function somaMeses(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

export function difMeses(de, ate) {
  const [a1, m1] = de.split('-').map(Number);
  const [a2, m2] = ate.split('-').map(Number);
  return (a2 * 12 + m2) - (a1 * 12 + m1);
}

const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function mesLabel(mes) {
  if (!mes) return '—';
  const [a, m] = mes.split('-').map(Number);
  return `${MES_CURTO[m - 1]}/${String(a).slice(2)}`;
}

/** Um item de renda/despesa está vigente no mês? `fim` é inclusivo. */
export const vigente = (item, mes) =>
  (!item.inicio || item.inicio <= mes) && (!item.fim || mes <= item.fim);

/* --------------------------------------------------------- fluxo de caixa --- */

/** Parcelas de passivos ainda em aberto no mês de referência. */
export function parcelasNoMes(dados, mes) {
  return (dados.passivos || []).filter((p) => vigente(p, mes) && p.parcela > 0);
}

export function fluxo(dados, mes = mesAtual()) {
  const rendas = (dados.rendas || []).filter((r) => vigente(r, mes));
  const despesas = (dados.despesas || []).filter((d) => vigente(d, mes));
  const parcelas = parcelasNoMes(dados, mes);

  const receita = rendas.reduce((s, r) => s + r.valor, 0);
  const custoDespesas = despesas.reduce((s, d) => s + d.valor, 0);
  const custoParcelas = parcelas.reduce((s, p) => s + p.parcela, 0);
  const saidas = custoDespesas + custoParcelas;

  return {
    mes,
    receita,
    despesas: custoDespesas,
    parcelas: custoParcelas,
    saidas,
    superavit: receita - saidas,
    taxaPoupanca: receita > 0 ? (receita - saidas) / receita : 0,
    detalhe: { rendas, despesas, parcelas },
  };
}

/* ----------------------------------------------------------- patrimônio --- */

export function patrimonio(dados) {
  const ativos = dados.ativos || [];
  const bruto = ativos.reduce((s, a) => s + a.valor, 0);
  const passivos = (dados.passivos || []).reduce((s, p) => s + (p.saldo || 0), 0);

  const porClasse = Object.keys(CLASSES)
    .map((classe) => {
      const itens = ativos.filter((a) => a.classe === classe);
      const valor = itens.reduce((s, a) => s + a.valor, 0);
      return {
        classe,
        label: CLASSES[classe].label,
        cor: CLASSES[classe].cor,
        valor,
        participacao: bruto > 0 ? valor / bruto : 0,
        itens,
      };
    })
    .filter((c) => c.valor > 0)
    .sort((a, b) => b.valor - a.valor);

  const investido = ativos.filter((a) => CLASSES[a.classe]?.investida).reduce((s, a) => s + a.valor, 0);
  const liquido = ativos.filter((a) => CLASSES[a.classe]?.liquida).reduce((s, a) => s + a.valor, 0);
  const rentMedia = investido > 0
    ? ativos.filter((a) => CLASSES[a.classe]?.investida).reduce((s, a) => s + (a.rentAA || 0) * a.valor, 0) / investido
    : 0;

  return { bruto, passivos, liquido: bruto - passivos, disponivel: liquido, investido, rentMedia, porClasse };
}

/* -------------------------------------------------------------- reserva --- */

export function reserva(dados, meses = null) {
  const alvoMeses = meses ?? dados.premissas?.reservaMeses ?? 6;
  const atual = (dados.ativos || []).filter((a) => a.ehReserva).reduce((s, a) => s + a.valor, 0);
  const custoMensal = fluxo(dados).saidas;
  const meta = custoMensal * alvoMeses;
  return {
    atual,
    meta,
    alvoMeses,
    custoMensal,
    falta: Math.max(0, meta - atual),
    pct: meta > 0 ? Math.min(1, atual / meta) : 0,
    cobertura: custoMensal > 0 ? atual / custoMensal : 0,
  };
}

/* ------------------------------------------------------ saúde financeira --- */

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, n));

export function saude(dados) {
  const p = patrimonio(dados);
  const f = fluxo(dados);
  const r = reserva(dados);

  // Liquidez: meses de despesa cobertos pelos ativos líquidos (6 = nota cheia).
  const liquidez = clamp((f.saidas > 0 ? p.disponivel / f.saidas : 6) / 6 * 100);
  // Endividamento: comprometimento da renda com parcelas (<=10% ótimo, >=50% zero).
  const comprometimento = f.receita > 0 ? f.parcelas / f.receita : 0;
  const endividamento = clamp((0.5 - comprometimento) / 0.4 * 100);
  // Reserva: progresso até a meta de meses definida.
  const reservaNota = clamp(r.pct * 100);
  // Capacidade de investir: taxa de poupança (30% = nota cheia).
  const capacidade = clamp(f.taxaPoupanca / 0.3 * 100);
  // Diversificação: concentração da carteira (índice HHI invertido).
  const hhi = p.porClasse.reduce((s, c) => s + c.participacao ** 2, 0);
  const n = Math.max(p.porClasse.length, 1);
  const diversificacao = n === 1 ? 0 : clamp((1 - hhi) / (1 - 1 / n) * 100);

  const fatores = [
    { chave: 'reserva',      label: 'Reserva de emergência',     nota: Math.round(reservaNota),    peso: 0.30 },
    { chave: 'capacidade',   label: 'Capacidade de investimento', nota: Math.round(capacidade),    peso: 0.20 },
    { chave: 'endividamento',label: 'Endividamento',              nota: Math.round(endividamento), peso: 0.20 },
    { chave: 'liquidez',     label: 'Liquidez',                   nota: Math.round(liquidez),      peso: 0.20 },
    { chave: 'diversificacao',label:'Diversificação',             nota: Math.round(diversificacao),peso: 0.10 },
  ].map((x) => ({ ...x, tom: x.nota >= 70 ? 'green' : x.nota >= 40 ? 'yellow' : 'red' }));

  const score = Math.round(fatores.reduce((s, x) => s + x.nota * x.peso, 0));
  const faixa = score >= 80 ? 'Sólida' : score >= 60 ? 'Em evolução' : score >= 40 ? 'Frágil' : 'Crítica';
  return { score, faixa, fatores, comprometimento };
}

/* ------------------------------------------------------------- projeção --- */

/** Juros compostos anuais com aportes mensais e crescimento do aporte. */
export function projetar(dados, opts = {}) {
  const pr = dados.premissas || {};
  const anos = opts.anos ?? 20;
  const r = (opts.rentabilidadeAA ?? pr.rentabilidadeAA ?? 11) / 100;
  const g = (opts.crescimentoAporteAA ?? pr.crescimentoRendaAA ?? 3) / 100;
  const inflacao = (opts.inflacaoAA ?? pr.inflacaoAA ?? 4.5) / 100;

  let vp = opts.patrimonioInicial ?? patrimonio(dados).liquido;
  let aporte = opts.aporteMensal ?? Math.max(0, fluxo(dados).superavit);
  const serie = [{ ano: 0, valor: vp, valorReal: vp, aporteAnual: 0 }];

  for (let ano = 1; ano <= anos; ano++) {
    vp = vp * (1 + r) + aporte * 12;
    serie.push({
      ano,
      valor: vp,
      valorReal: vp / (1 + inflacao) ** ano,
      aporteAnual: aporte * 12,
    });
    aporte *= 1 + g;
  }
  return serie;
}

/** Em quantos meses o patrimônio atinge um alvo, nas premissas informadas. */
export function mesesAte(alvo, opts = {}) {
  const { inicial = 0, aporteMensal = 0, rentabilidadeAA = 0 } = opts;
  const rm = (1 + rentabilidadeAA / 100) ** (1 / 12) - 1;
  let v = inicial;
  if (v >= alvo) return 0;
  if (aporteMensal <= 0 && rm <= 0) return Infinity;
  for (let m = 1; m <= 1200; m++) {
    v = v * (1 + rm) + aporteMensal;
    if (v >= alvo) return m;
  }
  return Infinity;
}

/* ------------------------------------------------- decisão sobre compras --- */

/**
 * Avalia uma compra pelo IMPACTO MARGINAL que ela causa — não pela situação
 * que já existia antes dela. Uma compra pequena não deve ser reprovada só
 * porque a reserva ainda está incompleta; ela é reprovada quando é ELA que
 * consome a reserva, atrasa metas ou não cabe no fluxo.
 */
export function avaliarCompra(dados, { valor = 0, metodo = 'avista', parcelas = 1, jurosAM = 0 } = {}) {
  const f = fluxo(dados);
  const p = patrimonio(dados);
  const r = reserva(dados);
  const brl = fBRL;
  const impactos = [];
  let pontos = 0;

  const parcelasN = Math.max(1, Math.round(parcelas));
  const i = jurosAM / 100;
  const pmt = metodo === 'parcelado' && i > 0
    ? (valor * i * (1 + i) ** parcelasN) / ((1 + i) ** parcelasN - 1)
    : valor / parcelasN;
  const mensal = metodo === 'parcelado' ? pmt : 0;
  const totalPago = metodo === 'parcelado' ? pmt * parcelasN : valor;

  // Quantos meses de superávit essa compra consome — a métrica que melhor
  // traduz "quanto isso atrasa tudo o que você quer".
  const atrasoMeses = f.superavit > 0 ? totalPago / f.superavit : Infinity;
  const caixaLivre = Math.max(0, p.disponivel - r.atual);

  if (metodo === 'avista') {
    if (valor > p.disponivel) {
      impactos.push({ label: 'Viabilidade', detalhe: `A compra excede seus ${brl(p.disponivel)} em ativos líquidos`, tom: 'red' });
      pontos += 3;
    } else if (valor > caixaLivre) {
      const consumido = valor - caixaLivre;
      impactos.push({ label: 'Impacto na reserva', detalhe: `Consome ${brl(consumido)} da reserva de emergência, que cairia para ${brl(r.atual - consumido)}`, tom: 'red' });
      pontos += 2;
    } else {
      impactos.push({ label: 'Impacto na reserva', detalhe: `Cabe nos ${brl(caixaLivre)} de caixa livre — a reserva fica intacta`, tom: 'green' });
    }
    impactos.push({
      label: 'Impacto no caixa',
      detalhe: `Saída única de ${brl(valor)} — restam ${brl(Math.max(0, p.disponivel - valor))} líquidos`,
      tom: valor > p.disponivel ? 'red' : valor > caixaLivre ? 'yellow' : 'green',
    });
  } else {
    const pctSuperavit = f.superavit > 0 ? mensal / f.superavit : Infinity;
    const tom = pctSuperavit > 0.5 ? 'red' : pctSuperavit > 0.25 ? 'yellow' : 'green';
    impactos.push({ label: 'Parcela mensal', detalhe: `${brl(mensal)} durante ${parcelasN} meses`, tom });
    impactos.push({
      label: '% do superávit',
      detalhe: f.superavit > 0
        ? `${Math.round(pctSuperavit * 100)}% do saldo mensal de ${brl(f.superavit)}`
        : 'Seu fluxo mensal já está negativo — não há saldo para a parcela',
      tom,
    });
    if (pctSuperavit > 0.5) pontos += 2; else if (pctSuperavit > 0.25) pontos += 1;

    if (i > 0) {
      const juros = totalPago - valor;
      const caro = juros > valor * 0.15;
      impactos.push({ label: 'Custo dos juros', detalhe: `${brl(juros)} a mais que o preço à vista (${jurosAM}% a.m. · total ${brl(totalPago)})`, tom: caro ? 'red' : 'yellow' });
      pontos += caro ? 2 : 1;
    }
  }

  impactos.push({
    label: 'Atraso nas metas',
    detalhe: Number.isFinite(atrasoMeses)
      ? `Equivale a ${fNum(atrasoMeses)} mês(es) do seu superávit — é o quanto suas metas atrasam`
      : 'Sem superávit mensal, essa compra não tem de onde sair',
    tom: atrasoMeses > 3 ? 'red' : atrasoMeses > 1 ? 'yellow' : 'green',
  });
  if (atrasoMeses > 3) pontos += 2; else if (atrasoMeses > 1) pontos += 1;

  const pesoPatrimonio = p.liquido > 0 ? totalPago / p.liquido : Infinity;
  impactos.push({
    label: 'Peso no patrimônio',
    detalhe: p.liquido > 0
      ? `${fNum(pesoPatrimonio * 100, 0)}% do seu patrimônio líquido de ${brl(p.liquido)}`
      : 'Seu patrimônio líquido atual é zero ou negativo',
    tom: pesoPatrimonio > 0.5 ? 'red' : pesoPatrimonio > 0.25 ? 'yellow' : 'green',
  });
  if (pesoPatrimonio > 0.5) pontos += 1;

  // Só penaliza a reserva incompleta quando a compra é grande FRENTE ao que falta.
  if (r.pct < 1 && r.falta > 0 && totalPago > r.falta * 0.25) {
    impactos.push({
      label: 'Blindagem adiada',
      detalhe: `Faltam ${brl(r.falta)} para a reserva; esta compra sozinha vale ${Math.round(totalPago / r.falta * 100)}% disso`,
      tom: 'yellow',
    });
    pontos += 1;
  }

  const veredito = pontos >= 3
    ? { label: 'Não comprar agora', tom: 'red', razao: 'A compra compromete sua reserva e/ou seu caixa mensal de forma relevante. Reforce a liquidez e reavalie em alguns meses.' }
    : pontos >= 1
      ? { label: 'Comprar com cautela', tom: 'yellow', razao: 'A compra é viável, mas pressiona seu orçamento. Considere reduzir o valor, alongar o prazo ou aguardar reforçar a reserva.' }
      : { label: 'Pode comprar', tom: 'green', razao: 'A compra cabe confortavelmente no seu orçamento sem ameaçar reserva ou metas. Mantenha o ritmo de aportes.' };

  return { ...veredito, pontos, valor, metodo, parcelas: parcelasN, mensal, totalPago, atrasoMeses, impactos };
}

/* --------------------------------------------- eventos futuros de fluxo --- */

export function eventosDoMes(dados, mes) {
  const ev = [];
  for (const r of dados.rendas || []) {
    if (r.fim === mes) ev.push({ tipo: 'fim_renda', texto: `Fim de "${r.nome}" (−${fBRL(r.valor)}/mês)`, tom: 'red' });
    if (r.inicio === mes && difMeses(mesAtual(), mes) > 0) ev.push({ tipo: 'inicio_renda', texto: `Início de "${r.nome}" (+${fBRL(r.valor)}/mês)`, tom: 'green' });
  }
  for (const d of dados.despesas || []) {
    if (d.fim === mes) ev.push({ tipo: 'fim_despesa', texto: `Fim da despesa "${d.nome}" (+${fBRL(d.valor)}/mês livres)`, tom: 'green' });
  }
  for (const p of dados.passivos || []) {
    if (p.fim === mes) ev.push({ tipo: 'quitacao', texto: `Quitação de "${p.nome}" (+${fBRL(p.parcela)}/mês livres)`, tom: 'green' });
  }
  return ev;
}

/* ------------------------------------ plano de metas mês a mês (alocador) --- */

/**
 * Simula a alocação do superávit entre as metas, respeitando prazos e
 * prioridades, e considerando que rendas/despesas entram e saem ao longo
 * do tempo. É o que transforma "quanto sobra" em "quando cada meta fecha".
 */
export function simularPlano(dados, { meses = 72, inicio = mesAtual() } = {}) {
  const objetivos = (dados.metas || []).map((m) => ({
    id: m.id, nome: m.nome, alvo: m.alvo, cor: m.cor,
    prazo: m.prazo || null, prioridade: m.prioridade ?? 3,
    saldo: m.acumulado || 0, concluidoEm: null,
  }));

  const linhas = [];
  for (let i = 0; i < meses; i++) {
    const mes = somaMeses(inicio, i);
    const fl = fluxo(dados, mes);
    let disponivel = Math.max(0, fl.superavit);
    const alocacoes = {};
    const pendentes = () => objetivos.filter((o) => o.saldo < o.alvo - 0.01);

    // 1ª passada — metas com prazo recebem o mínimo necessário para fechar no prazo.
    const comPrazo = pendentes()
      .filter((o) => o.prazo)
      .sort((a, b) => a.prazo.localeCompare(b.prazo) || a.prioridade - b.prioridade);
    for (const o of comPrazo) {
      if (disponivel <= 0.01) break;
      const restantes = Math.max(1, difMeses(mes, o.prazo) + 1);
      const necessario = (o.alvo - o.saldo) / restantes;
      const v = Math.min(disponivel, necessario);
      if (v > 0) { alocacoes[o.id] = (alocacoes[o.id] || 0) + v; o.saldo += v; disponivel -= v; }
    }

    // 2ª passada — o que sobrar acelera as metas de maior prioridade.
    const porPrioridade = pendentes()
      .sort((a, b) => a.prioridade - b.prioridade || (a.prazo || '9999-99').localeCompare(b.prazo || '9999-99'));
    for (const o of porPrioridade) {
      if (disponivel <= 0.01) break;
      const v = Math.min(disponivel, o.alvo - o.saldo);
      alocacoes[o.id] = (alocacoes[o.id] || 0) + v; o.saldo += v; disponivel -= v;
    }

    const concluidas = objetivos
      .filter((o) => !o.concluidoEm && o.saldo >= o.alvo - 0.01)
      .map((o) => { o.concluidoEm = mes; return { id: o.id, nome: o.nome, alvo: o.alvo, cor: o.cor }; });

    linhas.push({ mes, fluxo: fl, alocacoes, sobra: disponivel, concluidas, eventos: eventosDoMes(dados, mes) });
    if (!pendentes().length && !concluidas.length && i > 0) break;
  }

  // Agrupa meses idênticos em fases, para uma leitura de plano e não de planilha.
  const fases = [];
  for (const l of linhas) {
    const assinatura = Math.round(l.fluxo.superavit) + '|' + Object.keys(l.alocacoes).sort().join(',');
    const notavel = l.concluidas.length > 0 || l.eventos.length > 0;
    const ultima = fases[fases.length - 1];
    if (ultima && ultima.assinatura === assinatura && !notavel && !ultima.notavel) {
      ultima.fim = l.mes; ultima.meses += 1;
    } else {
      fases.push({ assinatura, notavel, ini: l.mes, fim: l.mes, meses: 1, linha: l });
    }
  }

  const marcos = objetivos.map((o) => ({
    id: o.id, nome: o.nome, alvo: o.alvo, cor: o.cor, prazo: o.prazo,
    concluidoEm: o.concluidoEm,
    noPrazo: o.prazo && o.concluidoEm ? o.concluidoEm <= o.prazo : null,
  }));

  return { linhas, fases, marcos, horizonte: linhas.length };
}

/* ----------------------------------------------------------- diagnóstico --- */

export function diagnostico(dados) {
  const f = fluxo(dados);
  const p = patrimonio(dados);
  const r = reserva(dados);
  const s = saude(dados);
  const plano = simularPlano(dados);
  const brl = fBRL;

  const fortes = [], fracos = [], riscos = [], oportunidades = [], recomendacoes = [];

  if (f.taxaPoupanca >= 0.3) fortes.push(`Taxa de poupança de ${Math.round(f.taxaPoupanca * 100)}% — sobram ${brl(f.superavit)} por mês.`);
  else if (f.taxaPoupanca > 0) fracos.push(`Taxa de poupança de apenas ${Math.round(f.taxaPoupanca * 100)}% — sobram ${brl(f.superavit)} por mês.`);
  else fracos.push(`Seu fluxo mensal está negativo em ${brl(-f.superavit)}. Nenhuma meta avança enquanto isso não virar.`);

  if (s.comprometimento <= 0.15) fortes.push(`Endividamento sob controle: parcelas consomem ${Math.round(s.comprometimento * 100)}% da renda.`);
  else if (s.comprometimento > 0.3) fracos.push(`Parcelas consomem ${Math.round(s.comprometimento * 100)}% da renda — acima do limite prudente de 30%.`);

  if (r.pct >= 1) fortes.push(`Reserva de emergência completa: ${brl(r.atual)} (${r.alvoMeses} meses de despesa).`);
  else fracos.push(`Reserva em ${Math.round(r.pct * 100)}% da meta — cobre ${fNum(r.cobertura)} mês(es) dos ${r.alvoMeses} pretendidos.`);

  if (p.rentMedia > 0) fortes.push(`Carteira rendendo ${fNum(p.rentMedia)}% a.a. em média sobre ${brl(p.investido)} investidos.`);
  if (p.porClasse.length <= 1 && p.bruto > 0) fracos.push('Todo o patrimônio está concentrado em uma única classe de ativo.');

  if (r.pct < 1) riscos.push(`Sem reserva completa, qualquer imprevisto acima de ${brl(r.atual)} vira dívida cara.`);

  // Riscos e oportunidades vindos de eventos datados de fluxo.
  for (let i = 0; i < 36; i++) {
    const mes = somaMeses(mesAtual(), i);
    for (const ev of eventosDoMes(dados, mes)) {
      const quando = mesLabel(mes);
      if (ev.tom === 'red') riscos.push(`${ev.texto} em ${quando} — o superávit cai para ${brl(fluxo(dados, somaMeses(mes, 1)).superavit)}/mês.`);
      else oportunidades.push(`${ev.texto} a partir de ${quando}.`);
    }
  }

  if (f.superavit > 0 && r.pct < 1) {
    const m = Math.ceil(r.falta / f.superavit);
    oportunidades.push(`No ritmo atual, a reserva completa fecharia em ~${m} mês(es) se todo o superávit fosse para ela.`);
  }

  // Recomendações priorizadas, derivadas do plano simulado.
  if (f.superavit <= 0) {
    recomendacoes.push({ prioridade: 'Alta', tom: 'red', texto: `Seu orçamento fecha negativo em ${brl(-f.superavit)}. Cortar despesas ou aumentar receita vem antes de qualquer investimento.` });
  }
  if (r.pct < 1) {
    const marco = plano.marcos.find((m) => m.nome.toLowerCase().includes('reserva'));
    recomendacoes.push({
      prioridade: 'Alta', tom: 'red',
      texto: `Completar a reserva de ${r.alvoMeses} meses (${brl(r.meta)}) é a prioridade — faltam ${brl(r.falta)}${marco?.concluidoEm ? `, previsto para ${mesLabel(marco.concluidoEm)}` : ''}.`,
    });
  }
  const atrasadas = plano.marcos.filter((m) => m.prazo && m.concluidoEm && !m.noPrazo);
  const inalcancaveis = plano.marcos.filter((m) => m.prazo && !m.concluidoEm);
  if (atrasadas.length) {
    recomendacoes.push({
      prioridade: 'Alta', tom: 'yellow',
      texto: atrasadas.length === 1
        ? `"${atrasadas[0].nome}" não fecha no prazo: previsão ${mesLabel(atrasadas[0].concluidoEm)} contra meta ${mesLabel(atrasadas[0].prazo)}. Reduza o alvo, adie o prazo ou aumente o aporte.`
        : `${atrasadas.length} metas não fecham no prazo com o fluxo atual (${atrasadas.map((m) => `${m.nome}: ${mesLabel(m.concluidoEm)} em vez de ${mesLabel(m.prazo)}`).join('; ')}). Revise prazos e prioridades — perseguir todas ao mesmo tempo é o que atrasa cada uma.`,
    });
  }
  if (inalcancaveis.length) {
    recomendacoes.push({
      prioridade: 'Alta', tom: 'red',
      texto: `${inalcancaveis.map((m) => `"${m.nome}"`).join(', ')} ${inalcancaveis.length === 1 ? 'não é alcançável' : 'não são alcançáveis'} no horizonte simulado com o superávit atual.`,
    });
  }
  if (s.comprometimento > 0.3) {
    recomendacoes.push({ prioridade: 'Alta', tom: 'red', texto: `Reduzir o endividamento: ${Math.round(s.comprometimento * 100)}% da renda vai para parcelas. Quitar o passivo de maior juros libera caixa imediatamente.` });
  }
  if (r.pct >= 1 && f.superavit > 0) {
    recomendacoes.push({ prioridade: 'Média', tom: 'teal', texto: `Com a reserva formada, direcione os ${brl(f.superavit)}/mês para a carteira de longo prazo, respeitando seu perfil de risco.` });
  }
  if (p.porClasse.length <= 2 && p.investido > 0) {
    recomendacoes.push({ prioridade: 'Média', tom: 'gold', texto: 'Diversificar entre classes de ativo reduz o risco da carteira sem exigir aporte adicional.' });
  }
  recomendacoes.push({ prioridade: 'Baixa', tom: 'teal', texto: 'Automatizar o aporte no dia do recebimento remove a decisão mensal e protege a taxa de poupança.' });

  return { fortes, fracos, riscos, oportunidades, recomendacoes, score: s.score, faixa: s.faixa };
}

/* ---------------------------------------------------------- lançamentos --- */

/* Lançamentos são o REALIZADO: o que de fato entrou e saiu. As despesas
   recorrentes são o PLANEJADO. Os dois nunca se somam — se somassem, cada
   conta de luz apareceria duas vezes. Eles se comparam, e é da diferença
   entre os dois que sai a informação útil. */

export const CATEGORIAS = [
  'Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Lazer',
  'Vestuário', 'Assinaturas', 'Trabalho', 'Impostos', 'Dívidas', 'Presentes', 'Outros',
];

/** Posição canônica da categoria — define a ordem de atribuição de cor. */
export const ordemCategoria = (nome) => {
  const i = CATEGORIAS.indexOf(nome);
  return i === -1 ? CATEGORIAS.length : i;
};

export const mesDaData = (data) => String(data || '').slice(0, 7);

export function transacoesDoMes(dados, mes = mesAtual()) {
  return (dados.transacoes || [])
    .filter((t) => mesDaData(t.data) === mes)
    .sort((a, b) => String(b.data).localeCompare(String(a.data)));
}

function agruparPorCategoria(transacoes) {
  const mapa = new Map();
  for (const t of transacoes) {
    const chave = t.categoria || 'Sem categoria';
    const atual = mapa.get(chave) || { categoria: chave, valor: 0, quantidade: 0 };
    atual.valor += t.valor;
    atual.quantidade += 1;
    mapa.set(chave, atual);
  }
  const total = [...mapa.values()].reduce((s, c) => s + c.valor, 0);
  return [...mapa.values()]
    .map((c) => ({ ...c, participacao: total > 0 ? c.valor / total : 0 }))
    .sort((a, b) => b.valor - a.valor);
}

export function resumoMes(dados, mes = mesAtual()) {
  const transacoes = transacoesDoMes(dados, mes);
  const entradas = transacoes.filter((t) => t.tipo === 'entrada').reduce((s, t) => s + t.valor, 0);
  const saidas = transacoes.filter((t) => t.tipo === 'saida').reduce((s, t) => s + t.valor, 0);
  return {
    mes, entradas, saidas,
    saldo: entradas - saidas,
    quantidade: transacoes.length,
    porCategoria: agruparPorCategoria(transacoes.filter((t) => t.tipo === 'saida')),
    transacoes,
  };
}

/**
 * Compara o orçamento com a realidade do mês, categoria a categoria.
 * O planejado vem das despesas recorrentes vigentes (mais as parcelas de
 * dívida, que entram como 'Dívidas'); o realizado, dos lançamentos.
 */
export function planejadoVsRealizado(dados, mes = mesAtual()) {
  const f = fluxo(dados, mes);
  const r = resumoMes(dados, mes);

  const planejadoPorCategoria = new Map();
  const somar = (categoria, valor) => planejadoPorCategoria.set(categoria, (planejadoPorCategoria.get(categoria) || 0) + valor);
  for (const d of f.detalhe.despesas) somar(d.categoria || 'Sem categoria', d.valor);
  for (const p of f.detalhe.parcelas) somar('Dívidas', p.parcela);

  const categorias = new Set([...planejadoPorCategoria.keys(), ...r.porCategoria.map((c) => c.categoria)]);
  const linhas = [...categorias].map((categoria) => {
    const planejado = planejadoPorCategoria.get(categoria) || 0;
    const realizado = r.porCategoria.find((c) => c.categoria === categoria)?.valor || 0;
    return {
      categoria, planejado, realizado,
      desvio: realizado - planejado,
      desvioPct: planejado > 0 ? realizado / planejado - 1 : null,
      naoOrcada: planejado === 0 && realizado > 0,
    };
  })
    // Uma categoria sem plano e sem gasto não diz nada — ex.: transporte
    // orçado em zero porque é coberto por vale-transporte.
    .filter((l) => l.planejado > 0 || l.realizado > 0)
    .sort((a, b) => b.realizado - a.realizado || b.planejado - a.planejado);

  const superavitRealizado = r.entradas - r.saidas;
  return {
    mes,
    planejado: { receita: f.receita, saidas: f.saidas, superavit: f.superavit },
    realizado: { receita: r.entradas, saidas: r.saidas, superavit: superavitRealizado },
    desvio: { receita: r.entradas - f.receita, saidas: r.saidas - f.saidas, superavit: superavitRealizado - f.superavit },
    linhas,
    naoOrcado: linhas.filter((l) => l.naoOrcada).reduce((s, l) => s + l.realizado, 0),
    temLancamentos: r.quantidade > 0,
  };
}

/**
 * Série dos últimos meses e desvio do mês corrente frente à própria média.
 * O mês em curso fica de fora da média — ainda está incompleto e puxaria
 * a referência para baixo todo dia 2.
 */
export function tendenciaGastos(dados, { meses = 6, ate = mesAtual() } = {}) {
  const serie = [];
  for (let i = meses - 1; i >= 0; i--) {
    const mes = somaMeses(ate, -i);
    const r = resumoMes(dados, mes);
    serie.push({ mes, entradas: r.entradas, saidas: r.saidas, saldo: r.saldo, quantidade: r.quantidade });
  }

  const anteriores = serie.slice(0, -1).filter((x) => x.quantidade > 0);
  const mediaSaidas = anteriores.length ? anteriores.reduce((s, x) => s + x.saidas, 0) / anteriores.length : 0;

  const acumulado = new Map();
  for (const x of anteriores) {
    for (const c of resumoMes(dados, x.mes).porCategoria) {
      acumulado.set(c.categoria, (acumulado.get(c.categoria) || 0) + c.valor);
    }
  }
  const mediaPorCategoria = [...acumulado.entries()]
    .map(([categoria, total]) => ({ categoria, media: total / anteriores.length }))
    .sort((a, b) => b.media - a.media);

  const atual = resumoMes(dados, ate);
  const desvios = atual.porCategoria.map((c) => {
    const referencia = mediaPorCategoria.find((x) => x.categoria === c.categoria)?.media ?? null;
    return {
      categoria: c.categoria, valor: c.valor, media: referencia,
      desvioPct: referencia > 0 ? c.valor / referencia - 1 : null,
    };
  });

  return { serie, mediaSaidas, mediaPorCategoria, desvios, mesesComDados: anteriores.length };
}

/* -------------------------------------------- panorama (contexto da IA) --- */

/** Snapshot completo e enxuto — é o que o assessor de IA recebe como fato. */
export function panorama(dados) {
  const f = fluxo(dados);
  const p = patrimonio(dados);
  const r = reserva(dados);
  const s = saude(dados);
  const plano = simularPlano(dados);

  const comparativo = planejadoVsRealizado(dados);
  const tendencia = tendenciaGastos(dados);

  return {
    mesReferencia: f.mes,
    gastosRealizados: comparativo.temLancamentos ? {
      aviso: 'Estes são os lançamentos que o usuário registrou no mês corrente, que pode estar incompleto. O fluxo planejado acima é o orçamento; estes são os gastos de fato.',
      entradas: comparativo.realizado.receita,
      saidas: comparativo.realizado.saidas,
      superavitRealizado: comparativo.realizado.superavit,
      desvioDoPlanejado: comparativo.desvio.superavit,
      gastoNaoOrcado: comparativo.naoOrcado,
      porCategoria: comparativo.linhas.map((l) => ({ categoria: l.categoria, planejado: l.planejado, realizado: l.realizado, desvio: l.desvio })),
      mediaMensalDeSaidas: tendencia.mediaSaidas,
      mesesComHistorico: tendencia.mesesComDados,
      categoriasAcimaDaMedia: tendencia.desvios.filter((x) => x.desvioPct > 0.2).map((x) => ({ categoria: x.categoria, valor: x.valor, media: x.media })),
    } : { aviso: 'O usuário ainda não registrou lançamentos. Toda a análise abaixo é sobre o orçamento planejado, não sobre gastos realizados.' },
    fluxoMensal: {
      receita: f.receita, despesas: f.despesas, parcelas: f.parcelas,
      superavit: f.superavit, taxaPoupanca: f.taxaPoupanca,
      rendas: f.detalhe.rendas.map((x) => ({ nome: x.nome, valor: x.valor, terminaEm: x.fim || null })),
      despesasDetalhe: f.detalhe.despesas.map((x) => ({ nome: x.nome, valor: x.valor, categoria: x.categoria, terminaEm: x.fim || null })),
    },
    patrimonio: {
      bruto: p.bruto, passivos: p.passivos, liquido: p.liquido,
      investido: p.investido, rentabilidadeMediaAA: p.rentMedia,
      porClasse: p.porClasse.map((c) => ({ classe: c.label, valor: c.valor, participacao: c.participacao })),
      ativos: (dados.ativos || []).map((a) => ({ nome: a.nome, classe: CLASSES[a.classe]?.label, valor: a.valor, rentAA: a.rentAA, ehReserva: !!a.ehReserva })),
      passivosDetalhe: (dados.passivos || []).map((x) => ({ nome: x.nome, saldo: x.saldo, parcela: x.parcela, quitaEm: x.fim || null, jurosAM: x.jurosAM || 0 })),
    },
    reserva: { atual: r.atual, meta: r.meta, alvoMeses: r.alvoMeses, coberturaMeses: r.cobertura, pct: r.pct },
    saude: { score: s.score, faixa: s.faixa, fatores: s.fatores.map((x) => ({ label: x.label, nota: x.nota })) },
    metas: plano.marcos.map((m) => ({
      nome: m.nome, alvo: m.alvo, prazo: m.prazo,
      previsaoConclusao: m.concluidoEm, dentroDoPrazo: m.noPrazo,
    })),
    premissas: dados.premissas,
    eventosFuturos: Array.from({ length: 36 }, (_, i) => somaMeses(f.mes, i))
      .flatMap((mes) => eventosDoMes(dados, mes).map((e) => ({ mes, ...e }))),
  };
}
