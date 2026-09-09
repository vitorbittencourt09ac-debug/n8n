/* Visão Geral — o retrato de uma tela só. Tudo calculado, nada fixo. */

import { getDados } from '../store.js';
import { brl, num, num1, pct, esc, cor, suave } from '../format.js';
import { cartaoStat, tituloSecao, barra, aviso, anel, nota } from '../ui.js';
import { linha as linhaGrafico } from '../charts.js';
import { fluxo, patrimonio, saude, diagnostico, mesLabel, eventosDoMes, somaMeses, mesAtual, resumoMes } from '../../../shared/engine.js';

export function telaPanorama() {
  const d = getDados();
  const f = fluxo(d);
  const p = patrimonio(d);
  const s = saude(d);
  const diag = diagnostico(d);
  // Quando há lançamentos, a Visão Geral mostra o plano E o que de fato ocorreu.
  const real = resumoMes(d);

  const hist = (d.historico || []).slice(-12);
  const serie = hist.map((h) => h.patrimonio);
  const g = linhaGrafico(serie.length ? serie : [p.bruto], 680, 175);

  const crescMes = hist.length >= 2 ? (hist.at(-1).patrimonio / hist.at(-2).patrimonio - 1) : 0;
  const crescAno = hist.length >= 2 ? (hist.at(-1).patrimonio / hist[0].patrimonio - 1) : 0;

  const metaPat = d.perfil?.metaPatrimonial || 1_000_000;
  const pctMeta = Math.max(0, p.liquido / metaPat * 100);

  // Próximo evento datado de fluxo — a informação que mais muda decisões.
  let proximoEvento = null;
  for (let i = 0; i < 36 && !proximoEvento; i++) {
    const mes = somaMeses(mesAtual(), i);
    const evs = eventosDoMes(d, mes);
    if (evs.length) proximoEvento = { mes, ...evs[0] };
  }

  const rotulosEixo = hist.length
    ? [hist[0], hist[Math.floor(hist.length / 3)], hist[Math.floor(2 * hist.length / 3)], hist.at(-1)]
      .filter(Boolean).map((h) => mesLabel(h.mes))
    : [];

  return `<div style="display:flex;flex-direction:column;gap:22px">

    <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:22px">
      <div class="card hov" style="padding:26px;display:flex;flex-direction:column">
        <div class="lbl">Patrimônio Líquido Atual</div>
        <div class="mono" style="font-size:42px;font-weight:600;letter-spacing:-.02em;margin-top:6px">${brl(p.liquido)}</div>
        <div style="display:flex;gap:22px;margin-top:14px;flex-wrap:wrap">
          <div><div style="font-size:11px;color:var(--text-3)">Patrimônio bruto</div>
            <div class="mono" style="font-size:16px;font-weight:500;margin-top:2px">${brl(p.bruto)}</div></div>
          <div><div style="font-size:11px;color:var(--text-3)">Passivos</div>
            <div class="mono" style="font-size:16px;font-weight:500;margin-top:2px;color:${p.passivos > 0 ? 'var(--red)' : 'var(--text)'}">${p.passivos > 0 ? '– ' : ''}${brl(p.passivos)}</div></div>
          <div><div style="font-size:11px;color:var(--text-3)">Variação no mês</div>
            <div class="mono" style="font-size:16px;font-weight:500;margin-top:2px;color:${crescMes >= 0 ? 'var(--green)' : 'var(--red)'}">${crescMes >= 0 ? '+' : ''}${num1(crescMes * 100)}%</div></div>
          <div><div style="font-size:11px;color:var(--text-3)">Variação no período</div>
            <div class="mono" style="font-size:16px;font-weight:500;margin-top:2px;color:${crescAno >= 0 ? 'var(--green)' : 'var(--red)'}">${crescAno >= 0 ? '+' : ''}${num1(crescAno * 100)}%</div></div>
        </div>
        <div style="margin-top:auto;padding-top:20px">
          <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-2);margin-bottom:7px">
            <span>Meta patrimonial · ${brl(metaPat)}</span>
            <span class="mono" style="color:var(--gold)">${pctMeta.toFixed(2).replace('.', ',')}%</span>
          </div>
          ${barra(pctMeta, 'linear-gradient(90deg,var(--green),var(--gold))')}
        </div>
      </div>

      <div class="card" style="padding:22px 24px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <div class="lbl">Evolução Patrimonial</div>
          <div style="font-size:11px;color:var(--text-3)">${hist.length} ${hist.length === 1 ? 'registro' : 'meses'}</div>
        </div>
        <svg viewBox="0 0 680 175" preserveAspectRatio="none" style="width:100%;height:175px;margin-top:10px;overflow:visible">
          <defs><linearGradient id="gradEvol" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--green)" stop-opacity=".30"/>
            <stop offset="100%" stop-color="var(--green)" stop-opacity="0"/></linearGradient></defs>
          <path d="${g.area}" fill="url(#gradEvol)"></path>
          <path d="${g.linha}" fill="none" stroke="var(--green)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
          <circle cx="${g.ultimo[0].toFixed(1)}" cy="${g.ultimo[1].toFixed(1)}" r="4" fill="var(--green)"></circle>
          <circle cx="${g.ultimo[0].toFixed(1)}" cy="${g.ultimo[1].toFixed(1)}" r="8" fill="var(--green)" opacity=".18"></circle>
        </svg>
        <div class="mono" style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-3);margin-top:4px">
          ${rotulosEixo.map((r) => `<span>${esc(r)}</span>`).join('')}
        </div>
      </div>
    </div>

    <div>
      ${tituloSecao(`Fluxo Financeiro · ${mesLabel(f.mes)}`, real.quantidade
        ? `<span style="font-size:12px;color:var(--text-3)">valores do orçamento · ${real.quantidade} lançamento(s) registrados no mês</span>`
        : '')}
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:12px">
        ${cartaoStat('Receitas', brl(f.receita), 'var(--green)', real.quantidade ? `realizado ${brl(real.entradas)}` : `${f.detalhe.rendas.length} fonte(s)`)}
        ${cartaoStat('Despesas e parcelas', brl(f.saidas), 'var(--red)', real.quantidade ? `realizado ${brl(real.saidas)}` : `${f.detalhe.despesas.length} despesa(s) + ${f.detalhe.parcelas.length} parcela(s)`)}
        ${cartaoStat('Saldo disponível', brl(f.superavit), f.superavit >= 0 ? '' : 'var(--red)', real.quantidade ? `realizado ${brl(real.saldo)}` : '')}
        ${cartaoStat('Taxa de poupança', pct(f.taxaPoupanca, 1), f.taxaPoupanca >= 0.2 ? 'var(--gold)' : 'var(--red)')}
      </div>
    </div>

    <div class="card" style="padding:26px">
      ${tituloSecao('Saúde Financeira')}
      <div style="display:grid;grid-template-columns:200px 1fr;gap:34px;align-items:center;margin-top:18px">
        ${anel(s.score / 100, s.score >= 70 ? 'green' : s.score >= 40 ? 'yellow' : 'red', 58, 15, 170, `
          <div class="mono" style="font-size:38px;font-weight:600">${s.score}</div>
          <div style="font-size:11px;color:var(--text-3);letter-spacing:.05em">de 100 · ${esc(s.faixa)}</div>`)}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px 30px">
          ${s.fatores.map((h) => `<div>
            <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px">
              <span style="color:var(--text-2)">${esc(h.label)}</span>
              <span class="mono" style="font-weight:600;color:${cor(h.tom)}">${h.nota}</span>
            </div>
            ${barra(h.nota, cor(h.tom), 6)}
          </div>`).join('')}
        </div>
      </div>
      ${diag.recomendacoes.length ? `<div style="margin-top:20px">${aviso('PRIORIDADE', esc(diag.recomendacoes[0].texto), diag.recomendacoes[0].tom)}</div>` : ''}
    </div>

    ${proximoEvento ? `<div>${aviso(
      'PRÓXIMO EVENTO',
      `<strong>${esc(mesLabel(proximoEvento.mes))}</strong> — ${esc(proximoEvento.texto)}. O superávit passa a ser de <span class="mono">${brl(fluxo(d, somaMeses(proximoEvento.mes, 1)).superavit)}</span>/mês a partir do mês seguinte.`,
      proximoEvento.tom === 'red' ? 'red' : 'teal',
    )}</div>` : ''}

    ${f.receita === 0 ? nota('Você ainda não cadastrou nenhuma fonte de renda. Vá em <strong>Meus Dados</strong> para começar — todos os cálculos deste painel dependem disso.') : ''}
  </div>`;
}
