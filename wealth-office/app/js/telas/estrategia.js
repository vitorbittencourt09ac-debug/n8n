/* Estratégia — metas, planejamento, projeção e central de decisões.
   Nada aqui é texto fixo: cada frase vem de uma simulação sobre os seus dados. */

import { getDados, ui } from '../store.js';
import { brl, num1, num0, pct, esc, cor, suave } from '../format.js';
import { cartaoStat, tituloSecao, barra, aviso, nota, vazio, pilulas, deslizante, etiqueta } from '../ui.js';
import { botaoAdicionar } from '../forms.js';
import { linha as linhaGrafico } from '../charts.js';
import { fluxo, patrimonio, projetar, simularPlano, diagnostico, avaliarCompra, mesLabel } from '../../../shared/engine.js';

/* -------------------------------------------------------------- metas ----- */

export function telaMetas() {
  const d = getDados();
  const plano = simularPlano(d);
  const metas = d.metas || [];

  return `<div style="display:flex;flex-direction:column;gap:20px">
    <div style="display:flex;justify-content:space-between;align-items:center">
      ${tituloSecao(`${metas.length} meta(s) · previsão calculada sobre o seu fluxo real`)}
      ${botaoAdicionar('add-meta', 'Nova meta')}
    </div>
    ${metas.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${metas.map((m) => {
        const marco = plano.marcos.find((x) => x.id === m.id);
        const p = m.alvo > 0 ? Math.min(100, m.acumulado / m.alvo * 100) : 0;
        const situacao = !marco?.concluidoEm ? { texto: 'Fora do horizonte', tom: 'red' }
          : marco.noPrazo === false ? { texto: `Atrasa para ${mesLabel(marco.concluidoEm)}`, tom: 'yellow' }
          : { texto: `Previsto ${mesLabel(marco.concluidoEm)}`, tom: 'green' };
        return `<div class="card hov linha" data-acao="edit-meta:${m.id}" role="button" tabindex="0" style="padding:24px;cursor:pointer">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px;gap:12px">
            <div><div style="font-size:16px;font-weight:600">${esc(m.nome)}</div>
              <div style="font-size:12px;color:var(--text-3);margin-top:3px">Prazo desejado · ${m.prazo ? esc(mesLabel(m.prazo)) : 'sem prazo'} · prioridade ${m.prioridade ?? 3}</div></div>
            <div class="mono" style="font-size:24px;font-weight:600;color:${cor(m.cor || 'teal')}">${Math.round(p)}%</div>
          </div>
          <div style="margin-bottom:12px">${barra(p, cor(m.cor || 'teal'), 9)}</div>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:12px">
            <span style="color:var(--text-2)">Acumulado <span class="mono" style="color:var(--text)">${brl(m.acumulado)}</span></span>
            <span style="color:var(--text-2)">Meta <span class="mono" style="color:var(--text)">${brl(m.alvo)}</span></span>
          </div>
          ${etiqueta(situacao.texto, situacao.tom)}
        </div>`;
      }).join('')}
    </div>` : `<div class="card">${vazio('Nenhuma meta cadastrada. Metas são o que transforma sobra de caixa em objetivo.', botaoAdicionar('add-meta', 'Criar primeira meta'))}</div>`}
    ${metas.length ? nota('A previsão de conclusão vem de uma simulação mês a mês: o superávit é distribuído entre as metas respeitando prazos e prioridades, e leva em conta rendas que terminam e dívidas que se encerram. Por isso pode divergir de uma divisão simples.') : ''}
  </div>`;
}

/* -------------------------------------------------------- planejamento ---- */

export function telaPlanejamento() {
  const d = getDados();
  const diag = diagnostico(d);
  const plano = simularPlano(d);
  const metasPorId = Object.fromEntries((d.metas || []).map((m) => [m.id, m]));

  const bloco = (titulo, tom, simbolo, itens) => `
    <div class="card" style="padding:24px">
      <div style="font-size:13px;font-weight:600;color:${cor(tom)};margin-bottom:14px;display:flex;align-items:center;gap:8px">
        <span style="width:8px;height:8px;border-radius:50%;background:${cor(tom)}"></span>${esc(titulo)}</div>
      ${itens.length ? itens.map((t) => `<div style="display:flex;gap:10px;padding:7px 0;font-size:13.5px;color:var(--text-2);line-height:1.5">
        <span style="color:${cor(tom)};flex:none">${simbolo}</span><span>${esc(t)}</span></div>`).join('')
        : '<div style="font-size:13px;color:var(--text-3)">Nada a destacar.</div>'}
    </div>`;

  const gridFases = '1.1fr .9fr 2fr 1.6fr';

  return `<div style="display:flex;flex-direction:column;gap:22px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
      ${bloco('Pontos fortes', 'green', '+', diag.fortes)}
      ${bloco('Pontos fracos', 'red', '–', diag.fracos)}
      ${bloco('Riscos', 'yellow', '!', diag.riscos)}
      ${bloco('Oportunidades', 'teal', '↗', diag.oportunidades)}
    </div>

    <div class="card" style="padding:26px">
      ${tituloSecao('Recomendações priorizadas')}
      <div style="margin-top:14px">
      ${diag.recomendacoes.map((r) => `<div style="display:flex;gap:14px;align-items:center;padding:13px 0;border-bottom:1px solid var(--border)">
        <span style="flex:none;width:74px;text-align:center;padding:5px 0;border-radius:7px;font-size:11px;font-weight:600;background:${suave(r.tom)};color:${cor(r.tom)}">${esc(r.prioridade)}</span>
        <span style="font-size:14px;line-height:1.5">${esc(r.texto)}</span></div>`).join('')}
      </div>
    </div>

    <div class="card" style="padding:26px">
      ${tituloSecao('Plano de sequência · simulado mês a mês', '<span style="font-size:12px;color:var(--text-3)">superávit alocado por prazo e prioridade</span>')}

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:20px 0">
        ${plano.marcos.map((m) => `<div style="padding:16px 18px;border-radius:12px;background:${suave(m.concluidoEm ? (m.noPrazo === false ? 'yellow' : 'green') : 'red')};border:1px solid ${cor(m.concluidoEm ? (m.noPrazo === false ? 'yellow' : 'green') : 'red')}">
          <div style="font-size:11.5px;color:var(--text-3)">${esc(m.nome)}</div>
          <div style="font-size:17px;font-weight:700;margin-top:5px;color:${cor(m.concluidoEm ? (m.noPrazo === false ? 'yellow' : 'green') : 'red')}">${m.concluidoEm ? esc(mesLabel(m.concluidoEm)) : 'Não alcançada'}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:3px">${brl(m.alvo)}${m.prazo ? ` · meta ${esc(mesLabel(m.prazo))}` : ''}</div>
        </div>`).join('')}
      </div>

      <div style="border:1px solid var(--border);border-radius:12px;overflow:hidden">
        <div style="display:grid;grid-template-columns:${gridFases};padding:12px 18px;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-3);font-weight:600;background:var(--surface-2)">
          <span>Período</span><span style="text-align:right">Superávit</span><span style="padding-left:16px">Destino do dinheiro</span><span style="padding-left:12px">Marco</span>
        </div>
        ${plano.fases.slice(0, 18).map((fa) => {
          const destinos = Object.entries(fa.linha.alocacoes)
            .filter(([, v]) => v > 0.5)
            .sort((a, b) => b[1] - a[1])
            .map(([id, v]) => `${esc(metasPorId[id]?.nome || id)} <span class="mono" style="color:var(--text-3)">${brl(v)}</span>`);
          const marcos = [...fa.linha.concluidas.map((c) => `✓ ${esc(c.nome)}`), ...fa.linha.eventos.map((e) => esc(e.texto))];
          const tom = fa.linha.concluidas.length ? 'green' : fa.linha.eventos.some((e) => e.tom === 'red') ? 'red' : fa.linha.eventos.length ? 'teal' : 'gray';
          return `<div style="display:grid;grid-template-columns:${gridFases};padding:14px 18px;border-top:1px solid var(--border);align-items:center;font-size:13px">
            <span style="font-weight:600">${esc(fa.ini === fa.fim ? mesLabel(fa.ini) : `${mesLabel(fa.ini)} → ${mesLabel(fa.fim)}`)}</span>
            <span class="mono" style="text-align:right;color:${fa.linha.fluxo.superavit >= 0 ? 'var(--text-2)' : 'var(--red)'}">${brl(fa.linha.fluxo.superavit)}</span>
            <span style="padding-left:16px;color:var(--text-2);line-height:1.5;font-size:12.5px">${destinos.join('<br>') || '—'}</span>
            <span style="display:flex;align-items:flex-start;gap:9px;padding-left:12px">
              <span style="width:7px;height:7px;border-radius:50%;flex:none;background:${cor(tom)};margin-top:5px"></span>
              <span style="color:var(--text-2);line-height:1.4;font-size:12.5px">${marcos.join('<br>') || '—'}</span></span>
          </div>`;
        }).join('')}
      </div>

      ${plano.marcos.some((m) => m.prazo && m.noPrazo === false) ? `<div style="margin-top:16px">${aviso(
        'ATENÇÃO',
        `Nem todas as metas fecham no prazo com o fluxo atual: ${plano.marcos.filter((m) => m.prazo && m.noPrazo === false).map((m) => `<strong>${esc(m.nome)}</strong> (previsto ${esc(mesLabel(m.concluidoEm))} contra meta ${esc(mesLabel(m.prazo))})`).join(', ')}. Ajuste o alvo, o prazo ou a prioridade — ou aumente o superávit.`,
        'yellow',
      )}</div>` : ''}
    </div>
  </div>`;
}

/* ------------------------------------------------------------ projeção ---- */

export function telaProjecao() {
  const d = getDados();
  const f = fluxo(d);
  const p = patrimonio(d);

  const aporte = ui.projAporte ?? Math.max(0, Math.round(f.superavit));
  const rent = ui.projRent ?? d.premissas.rentabilidadeAA;
  const cresc = ui.projCrescimento ?? d.premissas.crescimentoRendaAA;
  const H = ui.projHorizonte;

  const serie = projetar(d, { anos: 20, aporteMensal: aporte, rentabilidadeAA: rent, crescimentoAporteAA: cresc });
  const valores = serie.map((x) => x.valor);
  const g = linhaGrafico(valores, 680, 200);
  const alvo = serie[H];

  return `<div style="display:flex;flex-direction:column;gap:22px">
    <div class="card" style="padding:26px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px">
        <div>
          <div class="lbl">Patrimônio projetado em ${H} ${H === 1 ? 'ano' : 'anos'}</div>
          <div class="mono" style="font-size:40px;font-weight:600;color:var(--green);margin-top:5px">${brl(alvo.valor)}</div>
          <div style="font-size:12.5px;color:var(--text-3);margin-top:4px">
            equivale a <span class="mono">${brl(alvo.valorReal)}</span> em poder de compra de hoje (inflação de ${num1(d.premissas.inflacaoAA)}% a.a.)
          </div>
        </div>
        <div style="display:flex;gap:7px">${pilulas([1, 3, 5, 10, 20], H, 'horizonte', 'gold')}</div>
      </div>
      <svg viewBox="0 0 680 200" preserveAspectRatio="none" style="width:100%;height:200px;margin-top:18px;overflow:visible">
        <defs><linearGradient id="gradProj" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--gold)" stop-opacity=".28"/>
          <stop offset="100%" stop-color="var(--gold)" stop-opacity="0"/></linearGradient></defs>
        <path d="${g.area}" fill="url(#gradProj)"></path>
        <path d="${g.linha}" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
      </svg>
      <div class="mono" style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-3);margin-top:2px">
        <span>hoje</span><span>5a</span><span>10a</span><span>15a</span><span>20a</span></div>
    </div>

    <div style="display:grid;grid-template-columns:320px 1fr;gap:22px">
      <div class="card" style="padding:26px;display:flex;flex-direction:column;gap:22px">
        ${tituloSecao('Premissas')}
        ${deslizante('Aporte mensal', aporte, 'projAporte', 0, Math.max(5000, Math.ceil(aporte / 500) * 500 + 1000), 50, brl)}
        ${deslizante('Rentabilidade a.a.', rent, 'projRent', 0, 25, 0.5, (v) => `${num1(v)}%`)}
        ${deslizante('Crescimento do aporte a.a.', cresc, 'projCrescimento', 0, 15, 0.5, (v) => `${num1(v)}%`)}
        ${nota(`Superávit calculado hoje: <span class="mono" style="color:var(--text)">${brl(f.superavit)}</span>/mês. <button class="pillbtn" data-acao="proj-reset" style="background:none;border:none;color:var(--teal);padding:0;font-size:13px;text-decoration:underline">usar este valor</button>`)}
      </div>

      <div class="card" style="padding:26px">
        ${tituloSecao('Marcos de projeção')}
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-top:16px">
          ${[1, 3, 5, 10, 20].map((y) => {
            const on = H === y;
            return `<div style="padding:16px 14px;border-radius:12px;background:${on ? suave('gold') : 'var(--surface-2)'};border:1px solid ${on ? cor('gold') : 'var(--border)'}">
              <div style="font-size:12px;color:var(--text-3)">${y} ${y === 1 ? 'ano' : 'anos'}</div>
              <div class="mono" style="font-size:17px;font-weight:600;margin-top:6px;color:${on ? cor('gold') : 'var(--text)'}">${brl(serie[y].valor)}</div>
              <div class="mono" style="font-size:11px;color:var(--text-3);margin-top:3px">${brl(serie[y].valorReal)} reais de hoje</div>
            </div>`;
          }).join('')}
        </div>
        <div style="margin-top:18px">${nota(
          `Aportando ${brl(aporte)}/mês a ${num1(rent)}% a.a., partindo dos ${brl(p.liquido)} de hoje, você chega a <span class="mono" style="color:var(--text)">${brl(alvo.valor)}</span> em ${H} ${H === 1 ? 'ano' : 'anos'} — um avanço de ${brl(alvo.valor - p.liquido)}. Desse total, ${brl(serie.slice(1, H + 1).reduce((s, x) => s + x.aporteAnual, 0))} vem do seu bolso e o restante, dos juros.`,
        )}</div>
        ${aporte > f.superavit ? `<div style="margin-top:14px">${aviso('CUIDADO', `O aporte simulado (${brl(aporte)}) é maior que o seu superávit atual de ${brl(f.superavit)}. A projeção só se realiza se a sobra mensal aumentar.`, 'yellow')}</div>` : ''}
      </div>
    </div>
  </div>`;
}

/* ---------------------------------------------------- central de decisões -- */

export function telaDecisao() {
  const d = getDados();
  const dec = avaliarCompra(d, {
    valor: ui.compraValor || 0,
    metodo: ui.compraMetodo,
    parcelas: ui.compraParcelas,
    jurosAM: ui.compraJuros || 0,
  });

  return `<div style="display:grid;grid-template-columns:360px 1fr;gap:22px">
    <div class="card" style="padding:26px;display:flex;flex-direction:column;gap:22px">
      <div>
        <div style="font-size:18px;font-weight:700">Posso comprar isso?</div>
        <div style="font-size:13px;color:var(--text-2);margin-top:4px;line-height:1.5">Simule o impacto real de uma compra sobre a sua reserva, o seu caixa e as suas metas.</div>
      </div>

      <div>
        <div style="font-size:12px;color:var(--text-3);margin-bottom:8px">Valor da compra</div>
        <div style="display:flex;align-items:center;gap:8px;background:var(--bg-2);border:1px solid var(--border-2);border-radius:10px;padding:10px 14px">
          <span class="mono" style="color:var(--text-3)">R$</span>
          <input type="number" value="${ui.compraValor}" data-entrada="compraValor" min="0" step="10"
                 style="flex:1;background:none;border:none;outline:none;color:var(--text);font-size:18px;font-weight:600;font-family:var(--font-mono)">
        </div>
      </div>

      <div>
        <div style="font-size:12px;color:var(--text-3);margin-bottom:8px">Forma de pagamento</div>
        <div style="display:flex;gap:8px">
          ${pilulas([{ valor: 'avista', label: 'À vista' }, { valor: 'parcelado', label: 'Parcelado' }], ui.compraMetodo, 'compra-metodo', 'green')}
        </div>
      </div>

      ${ui.compraMetodo === 'parcelado' ? `
        ${deslizante('Parcelas', ui.compraParcelas, 'compraParcelas', 1, 48, 1, (v) => `${v}x`)}
        ${deslizante('Juros ao mês', ui.compraJuros, 'compraJuros', 0, 8, 0.1, (v) => `${num1(v)}%`)}
        <div style="font-size:12.5px;color:var(--text-3);line-height:1.5">
          Parcela de <span class="mono" style="color:var(--text)">${brl(dec.mensal)}</span> · total pago <span class="mono" style="color:var(--text)">${brl(dec.totalPago)}</span>
        </div>` : ''}
    </div>

    <div style="display:flex;flex-direction:column;gap:18px">
      <div style="background:${suave(dec.tom)};border:1px solid ${cor(dec.tom)};border-radius:16px;padding:26px;display:flex;align-items:center;gap:20px">
        <div style="width:54px;height:54px;border-radius:50%;background:${cor(dec.tom)};flex:none"></div>
        <div>
          <div class="mono" style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${cor(dec.tom)};font-weight:600">Veredito</div>
          <div style="font-size:26px;font-weight:700;color:var(--text);margin-top:2px">${esc(dec.label)}</div>
        </div>
      </div>

      <div class="card" style="padding:24px">
        ${tituloSecao('Análise de impacto')}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px">
          ${dec.impactos.map((i) => `<div style="padding:16px 18px;border-radius:12px;background:var(--surface-2);border-left:3px solid ${cor(i.tom)}">
            <div style="font-size:12px;color:var(--text-3)">${esc(i.label)}</div>
            <div style="font-size:14px;font-weight:500;margin-top:5px;line-height:1.45">${esc(i.detalhe)}</div>
          </div>`).join('')}
        </div>
        <div style="margin-top:18px;font-size:13.5px;color:var(--text-2);line-height:1.55">${esc(dec.razao)}</div>
      </div>

      <div>${nota('Quer a leitura completa, com alternativas? Pergunte ao <strong>Assessor de IA</strong> — ele usa exatamente esta mesma análise como base e sugere caminhos.')}</div>
    </div>
  </div>`;
}
