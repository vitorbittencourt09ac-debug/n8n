/* Lançamentos — o que de fato entrou e saiu.
   Enquanto as outras telas mostram o plano, esta mostra a realidade,
   e a comparação entre as duas é onde mora a informação útil. */

import { getDados, ui } from '../store.js';
import { brl, num1, num0, pct, esc, cor, suave } from '../format.js';
import { cartaoStat, tituloSecao, nota, vazio, linhaEditavel, cabecalhoTabela, aviso, paletaDeCategorias, barraBullet } from '../ui.js';
import { botaoAdicionar } from '../forms.js';
import { donut, barras } from '../charts.js';
import { resumoMes, planejadoVsRealizado, tendenciaGastos, mesLabel, somaMeses, mesAtual } from '../../../shared/engine.js';

const diaLabel = (data) => {
  const [a, m, dia] = String(data).split('-').map(Number);
  const semana = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(a, m - 1, dia).getDay()];
  return `${String(dia).padStart(2, '0')} · ${semana}`;
};

export function telaLancamentos() {
  const d = getDados();
  const mes = ui.mesLancamentos || mesAtual();
  const r = resumoMes(d, mes);
  const cmp = planejadoVsRealizado(d, mes);
  const t = tendenciaGastos(d, { ate: mes });

  // Uma paleta só para a tela inteira, derivada das categorias que aparecem
  // no comparativo (planejadas ou gastas). Assim a cor de "Alimentação" é a
  // mesma na rosca, na barra e na lista de lançamentos.
  const paleta = paletaDeCategorias(
    cmp.linhas.map((l) => ({ categoria: l.categoria, valor: Math.max(l.realizado, l.planejado) })),
  );
  const realizadoDe = (serie) => (serie.agrupada
    ? cmp.linhas.filter((l) => serie.dentro.includes(l.categoria)).reduce((s, l) => s + l.realizado, 0)
    : cmp.linhas.find((l) => l.categoria === serie.categoria)?.realizado || 0);
  const legenda = paleta.series
    .map((sv) => ({ ...sv, valor: realizadoDe(sv), participacao: r.saidas > 0 ? realizadoDe(sv) / r.saidas : 0 }))
    .filter((sv) => sv.valor > 0)
    .sort((a, b) => b.valor - a.valor);
  const fatias = donut(legenda.map((c) => ({ valor: c.valor, cor: c.cor })), 70, r.saidas);
  const grid = '1fr 2.4fr 1.3fr 1fr';

  // Lançamentos agrupados por dia, do mais recente para o mais antigo.
  const porDia = [];
  for (const lanc of r.transacoes) {
    const ultimo = porDia[porDia.length - 1];
    if (ultimo && ultimo.data === lanc.data) ultimo.itens.push(lanc);
    else porDia.push({ data: lanc.data, itens: [lanc] });
  }

  return `<div style="display:flex;flex-direction:column;gap:22px">

    <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:10px">
        <button class="pillbtn" data-acao="mes-lanc:${somaMeses(mes, -1)}" aria-label="Mês anterior"
          style="background:var(--surface);border:1px solid var(--border-2);color:var(--text-2);width:36px;height:36px;border-radius:9px;font-size:15px">‹</button>
        <div style="min-width:130px;text-align:center">
          <div class="mono" style="font-size:17px;font-weight:600">${esc(mesLabel(mes))}</div>
          <div style="font-size:11px;color:var(--text-3)">${r.quantidade} lançamento(s)</div>
        </div>
        <button class="pillbtn" data-acao="mes-lanc:${somaMeses(mes, 1)}" aria-label="Próximo mês"
          style="background:var(--surface);border:1px solid var(--border-2);color:var(--text-2);width:36px;height:36px;border-radius:9px;font-size:15px">›</button>
        ${mes !== mesAtual() ? `<button class="pillbtn" data-acao="mes-lanc:${mesAtual()}" style="background:transparent;border:none;color:var(--teal);font-size:12.5px;text-decoration:underline;padding:0 8px">voltar para hoje</button>` : ''}
      </div>
      <button class="pillbtn" data-acao="add-transacao" style="background:var(--green);border:none;color:#fff;padding:11px 20px;border-radius:10px;font-size:13.5px">+ Novo lançamento</button>
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
      ${cartaoStat('Entradas', brl(r.entradas), 'var(--green)')}
      ${cartaoStat('Saídas', brl(r.saidas), 'var(--red)')}
      ${cartaoStat('Saldo do mês', brl(r.saldo), r.saldo >= 0 ? '' : 'var(--red)')}
      ${cartaoStat('Gasto fora do orçamento', brl(cmp.naoOrcado), cmp.naoOrcado > 0 ? 'var(--gold)' : '', 'categorias sem previsão')}
    </div>

    ${!r.quantidade ? `<div class="card">${vazio(
      `Nenhum lançamento em ${mesLabel(mes)}. Registre o que você gasta no dia a dia e esta tela passa a comparar o seu orçamento com a realidade — categoria a categoria.`,
      botaoAdicionar('add-transacao', 'Registrar o primeiro'),
    )}</div>
    ${nota('As <strong>despesas recorrentes</strong> que você já cadastrou são o seu <em>plano</em>: aluguel, faculdade, academia. Os <strong>lançamentos</strong> são o <em>realizado</em>: o mercado de terça, o Uber de ontem. Os dois nunca se somam — se somassem, cada conta apareceria duas vezes. Eles se comparam.')}`
    : `

    <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:22px">
      <div class="card" style="padding:26px">
        ${tituloSecao('Planejado × realizado', `<span style="font-size:12px;color:var(--text-3)">${esc(mesLabel(mes))}</span>`)}

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:18px 0 22px">
          ${['receita', 'saidas', 'superavit'].map((chave) => {
            const rotulo = { receita: 'Receita', saidas: 'Saídas', superavit: 'Saldo' }[chave];
            const plan = cmp.planejado[chave];
            const real = cmp.realizado[chave];
            const dv = cmp.desvio[chave];
            // Gastar menos que o previsto é bom; receber menos, não.
            const bom = chave === 'saidas' ? dv <= 0 : dv >= 0;
            return `<div>
              <div style="font-size:11.5px;color:var(--text-3)">${rotulo}</div>
              <div class="mono" style="font-size:19px;font-weight:600;margin-top:4px">${brl(real)}</div>
              <div style="font-size:11.5px;color:var(--text-3);margin-top:3px">plano ${brl(plan)}</div>
              <div class="mono" style="font-size:12px;margin-top:4px;color:${bom ? 'var(--green)' : 'var(--red)'}">${dv >= 0 ? '+' : '−'}${brl(Math.abs(dv))}</div>
            </div>`;
          }).join('')}
        </div>

        <div style="border-top:1px solid var(--border);padding-top:16px">
          ${cmp.linhas.slice(0, 9).map((l) => `<div style="margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;align-items:baseline;font-size:13px;margin-bottom:7px;gap:12px">
              <span style="display:flex;align-items:center;gap:9px;min-width:0">
                <span style="width:8px;height:8px;border-radius:2px;flex:none;background:${paleta.cor(l.categoria)}"></span>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(l.categoria)}</span>
                ${l.naoOrcada ? '<span style="font-size:10px;padding:2px 6px;border-radius:4px;background:var(--gold-soft);color:var(--gold);font-weight:600;flex:none">FORA DO PLANO</span>' : ''}
              </span>
              <span class="mono" style="font-size:12.5px;white-space:nowrap;color:${l.desvio > 0 ? cor('red') : 'var(--text)'}">
                ${brl(l.realizado)}${l.planejado > 0 ? ` <span style="color:var(--text-3)">de ${brl(l.planejado)}</span>` : ''}
              </span>
            </div>
            ${barraBullet(l.realizado, l.planejado, paleta.cor(l.categoria))}
          </div>`).join('')}
          <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--text-3);margin-top:10px">
            <span style="display:inline-block;width:2px;height:12px;background:var(--text);border-radius:1px"></span>
            <span>marca vertical = orçado · barra = gasto · barra vermelha ultrapassou o orçamento</span>
          </div>
        </div>
      </div>

      <div class="card" style="padding:26px;display:flex;flex-direction:column;align-items:center;gap:16px">
        <div style="align-self:flex-start">
          <div style="font-size:11.5px;color:var(--text-3)">Saídas por categoria</div>
          <div class="mono" style="font-size:26px;font-weight:600;color:var(--red)">${brl(r.saidas)}</div>
        </div>
        ${r.saidas > 0 ? `<svg viewBox="0 0 180 180" style="width:190px;height:190px;transform:rotate(-90deg)">
          ${fatias.map((f) => `<circle cx="90" cy="90" r="70" fill="none" stroke="${f.cor}" stroke-width="24" stroke-dasharray="${f.dash}" stroke-dashoffset="${f.offset}"></circle>`).join('')}
        </svg>` : vazio('Sem saídas registradas no mês.')}
        <div style="align-self:stretch;display:flex;flex-direction:column;gap:10px">
          ${legenda.map((c) => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;gap:10px" ${c.agrupada ? `title="${esc(c.dentro.join(', '))}"` : ''}>
            <span style="display:flex;align-items:center;gap:9px;min-width:0">
              <span style="width:9px;height:9px;border-radius:3px;flex:none;background:${c.cor}"></span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.categoria)}</span></span>
            <span class="mono" style="white-space:nowrap">${brl(c.valor)} <span style="color:var(--text-3)">${num0(c.participacao * 100)}%</span></span>
          </div>`).join('')}
        </div>
      </div>
    </div>

    ${t.mesesComDados >= 2 ? `<div class="card" style="padding:26px">
      ${tituloSecao(`Tendência · últimos ${t.serie.length} meses`, `<span style="font-size:12px;color:var(--text-3)">média de saídas: ${brl(t.mediaSaidas)}</span>`)}
      <div style="display:flex;align-items:flex-end;gap:14px;height:120px;margin:20px 0 8px">
        ${barras(t.serie.map((x) => x.saidas), 100).map((b, i) => {
          const acima = t.mediaSaidas > 0 && b.valor > t.mediaSaidas * 1.1;
          const atual = t.serie[i].mes === mes;
          return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:7px;justify-content:flex-end;height:100%">
            <span class="mono" style="font-size:10.5px;color:var(--text-3)">${b.valor > 0 ? brl(b.valor).replace('R$ ', '') : ''}</span>
            <div style="width:100%;max-width:56px;height:${b.altura}px;border-radius:6px 6px 0 0;background:${acima ? cor('red') : cor('teal')};opacity:${atual ? 1 : .55}"></div>
          </div>`;
        }).join('')}
      </div>
      <div style="display:flex;gap:14px">
        ${t.serie.map((x) => `<div class="mono" style="flex:1;text-align:center;font-size:11px;color:${x.mes === mes ? 'var(--text)' : 'var(--text-3)'}">${esc(mesLabel(x.mes))}</div>`).join('')}
      </div>
      ${t.desvios.filter((x) => x.desvioPct > 0.2).length ? `<div style="margin-top:20px">${aviso(
        'ACIMA DA MÉDIA',
        t.desvios.filter((x) => x.desvioPct > 0.2).slice(0, 3)
          .map((x) => `<strong>${esc(x.categoria)}</strong> ${brl(x.valor)} contra média de ${brl(x.media)} (+${num0(x.desvioPct * 100)}%)`).join(' · '),
        'yellow',
      )}</div>` : ''}
    </div>` : ''}

    <div class="card" style="overflow:hidden">
      <div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
        <div class="sec-title">Lançamentos de ${esc(mesLabel(mes))}</div>${botaoAdicionar('add-transacao', 'Novo lançamento')}
      </div>
      ${cabecalhoTabela(grid, [{ texto: 'Dia' }, { texto: 'Descrição' }, { texto: 'Categoria' }, { texto: 'Valor', alinhar: 'right' }])}
      ${porDia.map((g) => g.itens.map((lanc, i) => linhaEditavel({
        grid,
        celulas: [
          `<span class="mono" style="font-size:12.5px;color:var(--text-3)">${i === 0 ? esc(diaLabel(g.data)) : ''}</span>`,
          `<span style="font-weight:500">${esc(lanc.descricao)}</span>`,
          `<span style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--text-2)">
            <span style="width:8px;height:8px;border-radius:2px;flex:none;background:${paleta.cor(lanc.categoria || 'Sem categoria')}"></span>${esc(lanc.categoria || 'Sem categoria')}</span>`,
          `<span class="mono" style="text-align:right;font-weight:600;color:${lanc.tipo === 'entrada' ? 'var(--green)' : 'var(--text)'}">${lanc.tipo === 'entrada' ? '+' : '−'} ${brl(lanc.valor)}</span>`,
        ],
      }, `edit-transacao:${lanc.id}`)).join('')).join('')}
    </div>`}
  </div>`;
}
