/* Balanço — contas, compromissos, reserva, carteira e patrimônio.
   Todas as tabelas são editáveis: clicar numa linha abre o formulário dela. */

import { getDados, ui } from '../store.js';
import { brl, num1, pct, esc, cor, suave } from '../format.js';
import { cartaoStat, tituloSecao, barra, etiqueta, anel, nota, vazio, linhaEditavel, cabecalhoTabela, rodapeTabela, pilulas } from '../ui.js';
import { botaoAdicionar } from '../forms.js';
import { donut } from '../charts.js';
import { fluxo, patrimonio, reserva, saude, mesLabel, CLASSES } from '../../../shared/engine.js';

/* ------------------------------------------------------------- contas ----- */

export function telaContas() {
  const d = getDados();
  const f = fluxo(d);
  const p = patrimonio(d);

  const contas = (d.contas || []).map((c) => ({
    ...c,
    saldo: (d.ativos || []).filter((a) => a.contaId === c.id).reduce((s, a) => s + a.valor, 0),
    qtd: (d.ativos || []).filter((a) => a.contaId === c.id).length,
  }));
  const semConta = (d.ativos || []).filter((a) => !contas.some((c) => c.id === a.contaId));
  const total = contas.reduce((s, c) => s + c.saldo, 0) + semConta.reduce((s, a) => s + a.valor, 0);
  const grid = '1.5fr 1fr .9fr .9fr';

  return `<div style="display:flex;flex-direction:column;gap:22px">
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
      ${cartaoStat('Saldo consolidado', brl(total), 'var(--green)')}
      ${cartaoStat('Contas ativas', contas.length, '')}
      ${cartaoStat('Liquidez imediata', f.saidas > 0 ? `${num1(p.disponivel / f.saidas)} meses` : '—', '', 'ativos líquidos ÷ custo mensal')}
    </div>
    <div class="card" style="overflow:hidden">
      <div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
        <div class="sec-title">Contas e instituições</div>${botaoAdicionar('add-conta', 'Nova conta')}
      </div>
      ${contas.length ? cabecalhoTabela(grid, [{ texto: 'Conta' }, { texto: 'Saldo', alinhar: 'right' }, { texto: 'Ativos', alinhar: 'right' }, { texto: 'Tipo', alinhar: 'right' }]) : ''}
      ${contas.map((c) => linhaEditavel({
        grid,
        celulas: [
          `<span style="display:flex;align-items:center;gap:12px"><span style="width:9px;height:9px;border-radius:50%;background:${esc(c.cor || '#7e8d87')}"></span><span style="font-weight:500">${esc(c.nome)}</span></span>`,
          `<span class="mono" style="text-align:right;font-weight:500">${brl(c.saldo)}</span>`,
          `<span class="mono" style="text-align:right;color:var(--text-2)">${c.qtd}</span>`,
          `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(c.tipo || '—')}</span>`,
        ],
      }, `edit-conta:${c.id}`)).join('')}
      ${!contas.length ? vazio('Nenhuma conta cadastrada.', botaoAdicionar('add-conta', 'Nova conta')) : ''}
      ${semConta.length ? `<div style="padding:14px 24px;border-bottom:1px solid var(--border);font-size:12.5px;color:var(--text-3)">
        ${semConta.length} ativo(s) sem conta vinculada · ${brl(semConta.reduce((s, a) => s + a.valor, 0))}</div>` : ''}
      ${contas.length ? rodapeTabela(grid, [
        '<span style="font-weight:600">Total</span>',
        `<span class="mono" style="text-align:right;font-weight:600;color:var(--green)">${brl(total)}</span>`, '<span></span>', '<span></span>',
      ]) : ''}
    </div>
    ${nota('O saldo de cada conta é a soma dos ativos vinculados a ela — assim um mesmo valor nunca é digitado em dois lugares. Para mudar um saldo, edite o ativo correspondente em <strong>Patrimônio</strong>.')}
  </div>`;
}

/* ------------------------------------------------------- compromissos ----- */

export function telaCompromissos() {
  const d = getDados();
  const f = fluxo(d);
  const s = saude(d);
  const p = patrimonio(d);

  const despesas = f.detalhe.despesas;
  const passivos = d.passivos || [];
  const comprometimento = s.comprometimento;
  const tom = comprometimento <= 0.2 ? 'green' : comprometimento <= 0.35 ? 'yellow' : 'red';
  const rotulo = { green: 'Saudável', yellow: 'Atenção', red: 'Crítico' }[tom];
  const gridD = '1.6fr 1fr 1.2fr 1fr';
  const gridP = '1.6fr 1fr 1fr 1.2fr';

  return `<div style="display:flex;flex-direction:column;gap:22px">
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
      ${cartaoStat('Saída mensal total', brl(f.saidas), '')}
      ${cartaoStat('Despesas recorrentes', brl(f.despesas), '', `${despesas.length} item(ns)`)}
      ${cartaoStat('Parcelas de dívida', brl(f.parcelas), f.parcelas > 0 ? 'var(--red)' : '', `${pct(comprometimento, 0)} da renda`)}
      <div class="stat" style="display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:8px">
        <div style="font-size:11.5px;color:var(--text-3)">Endividamento</div>${etiqueta(rotulo, tom)}
      </div>
    </div>

    <div class="card" style="overflow:hidden">
      <div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
        <div class="sec-title">Despesas recorrentes</div>${botaoAdicionar('add-despesa', 'Nova despesa')}
      </div>
      ${despesas.length ? cabecalhoTabela(gridD, [{ texto: 'Despesa' }, { texto: 'Valor mensal', alinhar: 'right' }, { texto: 'Categoria', alinhar: 'right' }, { texto: 'Vigência', alinhar: 'right' }]) : ''}
      ${despesas.map((x) => linhaEditavel({
        grid: gridD,
        celulas: [
          `<span style="font-weight:500">${esc(x.nome)}</span>`,
          `<span class="mono" style="text-align:right;font-weight:600">${brl(x.valor)}</span>`,
          `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(x.categoria || '—')}</span>`,
          `<span style="text-align:right;font-size:12.5px;color:${x.fim ? 'var(--gold)' : 'var(--text-2)'}">${x.fim ? `até ${esc(mesLabel(x.fim))}` : 'contínua'}</span>`,
        ],
      }, `edit-despesa:${x.id}`)).join('')}
      ${!despesas.length ? vazio('Nenhuma despesa cadastrada.', botaoAdicionar('add-despesa', 'Nova despesa')) : ''}
      ${despesas.length ? rodapeTabela(gridD, [
        '<span style="font-weight:600">Total mensal</span>',
        `<span class="mono" style="text-align:right;font-weight:600">${brl(f.despesas)}</span>`, '<span></span>', '<span></span>',
      ]) : ''}
    </div>

    <div class="card" style="overflow:hidden">
      <div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
        <div class="sec-title">Dívidas com saldo devedor</div>${botaoAdicionar('add-passivo', 'Nova dívida')}
      </div>
      ${passivos.length ? cabecalhoTabela(gridP, [{ texto: 'Dívida' }, { texto: 'Saldo devedor', alinhar: 'right' }, { texto: 'Parcela', alinhar: 'right' }, { texto: 'Quitação', alinhar: 'right' }]) : ''}
      ${passivos.map((x) => linhaEditavel({
        grid: gridP,
        celulas: [
          `<span style="font-weight:500">${esc(x.nome)}${x.jurosAM ? `<span style="color:var(--red);font-size:12px"> · ${num1(x.jurosAM)}% a.m.</span>` : ''}</span>`,
          `<span class="mono" style="text-align:right;font-weight:600;color:var(--red)">${brl(x.saldo)}</span>`,
          `<span class="mono" style="text-align:right">${brl(x.parcela)}</span>`,
          `<span style="text-align:right;font-size:12.5px;color:var(--gold)">${x.fim ? esc(mesLabel(x.fim)) : 'sem prazo'}</span>`,
        ],
      }, `edit-passivo:${x.id}`)).join('')}
      ${!passivos.length ? vazio('Nenhuma dívida com saldo devedor. Excelente.') : ''}
      ${passivos.length ? rodapeTabela(gridP, [
        '<span style="font-weight:600">Total devedor</span>',
        `<span class="mono" style="text-align:right;font-weight:600;color:var(--red)">${brl(p.passivos)}</span>`,
        `<span class="mono" style="text-align:right;font-weight:600">${brl(f.parcelas)}</span>`, '<span></span>',
      ]) : ''}
    </div>

    ${nota('<strong>Despesa recorrente</strong> é custo de vida: sai todo mês e não tem saldo a quitar. <strong>Dívida</strong> tem um saldo devedor que reduz seu patrimônio líquido e uma data de quitação. A distinção importa: quitar dívida aumenta patrimônio, cortar despesa aumenta fluxo.')}
  </div>`;
}

/* ------------------------------------------------------------ reserva ----- */

export function telaReserva() {
  const d = getDados();
  const meses = ui.reservaMeses ?? d.premissas?.reservaMeses ?? 6;
  const r = reserva(d, meses);
  const f = fluxo(d);
  const ativosReserva = (d.ativos || []).filter((a) => a.ehReserva);
  const mesesParaCompletar = f.superavit > 0 ? Math.ceil(r.falta / f.superavit) : null;

  return `<div style="display:grid;grid-template-columns:320px 1fr;gap:22px">
    <div class="card" style="padding:26px;display:flex;flex-direction:column;align-items:center;gap:20px">
      <div style="display:flex;gap:8px;align-self:stretch">${pilulas([
        { valor: 3, label: '3 meses' }, { valor: 6, label: '6 meses' }, { valor: 12, label: '12 meses' },
      ], meses, 'reserva-meses', 'teal')}</div>
      ${anel(r.pct, r.pct >= 1 ? 'green' : r.pct >= 0.5 ? 'yellow' : 'red', 70, 18, 200, `
        <div class="mono" style="font-size:40px;font-weight:600;color:${cor(r.pct >= 1 ? 'green' : r.pct >= 0.5 ? 'yellow' : 'red')}">${Math.round(r.pct * 100)}%</div>
        <div style="font-size:11px;color:var(--text-3)">da meta atingido</div>`)}
      <div style="text-align:center;font-size:12.5px;color:var(--text-2);line-height:1.5">
        Cobre <span class="mono" style="color:var(--text)">${num1(r.cobertura)}</span> mês(es)<br>do seu custo de ${brl(r.custoMensal)}
      </div>
    </div>

    <div class="card" style="padding:26px;display:flex;flex-direction:column;gap:20px">
      ${tituloSecao(`Reserva de emergência — meta de ${meses} meses`)}
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px">
        <div><div style="font-size:11.5px;color:var(--text-3)">Reserva atual</div>
          <div class="mono" style="font-size:24px;font-weight:600;margin-top:4px;color:var(--teal)">${brl(r.atual)}</div></div>
        <div><div style="font-size:11.5px;color:var(--text-3)">Meta necessária</div>
          <div class="mono" style="font-size:24px;font-weight:600;margin-top:4px">${brl(r.meta)}</div></div>
        <div><div style="font-size:11.5px;color:var(--text-3)">Falta acumular</div>
          <div class="mono" style="font-size:24px;font-weight:600;margin-top:4px;color:var(--gold)">${brl(r.falta)}</div></div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-2);margin-bottom:8px">
          <span>Progresso</span><span class="mono">${Math.round(r.pct * 100)}%</span></div>
        ${barra(r.pct * 100, 'linear-gradient(90deg,var(--teal),var(--green))', 10)}
      </div>

      <div>
        <div style="font-size:12px;color:var(--text-3);margin-bottom:10px">Ativos marcados como reserva</div>
        ${ativosReserva.length ? ativosReserva.map((a) => `
          <div class="linha" data-acao="edit-ativo:${a.id}" role="button" tabindex="0" style="display:flex;justify-content:space-between;align-items:center;padding:11px 14px;border:1px solid var(--border);border-radius:10px;margin-bottom:8px;cursor:pointer;font-size:13.5px">
            <span>${esc(a.nome)} ${a.pctIndexador ? `<span style="color:var(--text-3);font-size:12px">· ${a.pctIndexador}% do ${esc(a.indexador)}</span>` : ''}</span>
            <span class="mono" style="font-weight:600;color:var(--teal)">${brl(a.valor)}</span>
          </div>`).join('')
          : vazio('Nenhum ativo marcado como reserva. Edite um ativo em Patrimônio e marque a opção "faz parte da reserva de emergência".')}
      </div>

      ${nota(r.pct >= 1
        ? `Reserva completa. Com ${brl(r.atual)} você cobre ${num1(r.cobertura)} meses sem nenhuma renda. A partir daqui, o superávit pode ir integralmente para as metas de longo prazo.`
        : mesesParaCompletar
          ? `Faltam <span class="mono" style="color:var(--text)">${brl(r.falta)}</span>. Direcionando todo o superávit de ${brl(f.superavit)}/mês, a reserva fecharia em <strong>${mesesParaCompletar} mês(es)</strong> — mas o superávit muda quando rendas terminam. Veja a simulação real em <strong>Planejamento</strong>.`
          : `Faltam ${brl(r.falta)} e não há superávit mensal para alocar. Aumentar a receita ou cortar despesas é o passo anterior a qualquer investimento.`)}
    </div>
  </div>`;
}

/* ----------------------------------------------------------- carteira ----- */

export function telaCarteira() {
  const d = getDados();
  const p = patrimonio(d);
  const investidos = (d.ativos || []).filter((a) => CLASSES[a.classe]?.investida);
  const total = investidos.reduce((s, a) => s + a.valor, 0);
  const porClasse = p.porClasse.filter((c) => CLASSES[c.classe]?.investida);
  const fatias = donut(porClasse.map((c) => ({ valor: c.valor, cor: c.cor })), 70, total);
  const grid = '1.5fr 1fr .8fr .8fr';

  return `<div style="display:grid;grid-template-columns:340px 1fr;gap:22px">
    <div class="card" style="padding:26px;display:flex;flex-direction:column;align-items:center;gap:14px">
      <div style="align-self:flex-start">
        <div style="font-size:11.5px;color:var(--text-3)">Total investido</div>
        <div class="mono" style="font-size:28px;font-weight:600;color:var(--green)">${brl(total)}</div>
      </div>
      ${total > 0 ? `<div style="position:relative;display:flex;align-items:center;justify-content:center">
        <svg viewBox="0 0 180 180" style="width:210px;height:210px;transform:rotate(-90deg)">
          ${fatias.map((s) => `<circle cx="90" cy="90" r="70" fill="none" stroke="${s.cor}" stroke-width="22" stroke-dasharray="${s.dash}" stroke-dashoffset="${s.offset}"></circle>`).join('')}
        </svg>
        <div style="position:absolute;text-align:center">
          <div class="mono" style="font-size:22px;font-weight:600;color:var(--green)">${num1(p.rentMedia)}%</div>
          <div style="font-size:11px;color:var(--text-3)">rent. média a.a.</div></div>
      </div>` : vazio('Sem ativos investidos ainda.')}
      <div style="align-self:stretch;display:flex;flex-direction:column;gap:9px;margin-top:6px">
        ${porClasse.map((c) => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px">
          <span style="display:flex;align-items:center;gap:9px"><span style="width:9px;height:9px;border-radius:3px;background:${c.cor}"></span>${esc(c.label)}</span>
          <span class="mono" style="color:var(--text-2)">${num1(total > 0 ? c.valor / total * 100 : 0)}%</span></div>`).join('')}
      </div>
    </div>

    <div class="card" style="overflow:hidden">
      <div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
        <div class="sec-title">Ativos investidos</div>${botaoAdicionar('add-ativo', 'Novo ativo')}
      </div>
      ${investidos.length ? cabecalhoTabela(grid, [{ texto: 'Ativo' }, { texto: 'Valor', alinhar: 'right' }, { texto: 'Rent. a.a.', alinhar: 'right' }, { texto: 'Participação', alinhar: 'right' }]) : ''}
      ${investidos.map((a) => linhaEditavel({
        grid,
        celulas: [
          `<span style="display:flex;align-items:center;gap:11px"><span style="width:9px;height:9px;border-radius:50%;background:${CLASSES[a.classe]?.cor}"></span>
            <span><span style="font-weight:500">${esc(a.nome)}</span>${a.pctIndexador ? `<span style="color:var(--text-3);font-size:12px"> · ${a.pctIndexador}% do ${esc(a.indexador)}</span>` : ''}</span></span>`,
          `<span class="mono" style="text-align:right;font-weight:500">${brl(a.valor)}</span>`,
          `<span class="mono" style="text-align:right;color:var(--green)">${a.rentAA ? `+${num1(a.rentAA)}%` : '—'}</span>`,
          `<span class="mono" style="text-align:right;color:var(--text-2)">${num1(total > 0 ? a.valor / total * 100 : 0)}%</span>`,
        ],
      }, `edit-ativo:${a.id}`)).join('')}
      ${!investidos.length ? vazio('Nenhum ativo investido cadastrado.', botaoAdicionar('add-ativo', 'Novo ativo')) : ''}
    </div>
  </div>`;
}

/* --------------------------------------------------------- patrimônio ----- */

export function telaPatrimonio() {
  const d = getDados();
  const p = patrimonio(d);
  const fatias = donut(p.porClasse.map((c) => ({ valor: c.valor, cor: c.cor })), 70, p.bruto);
  const grid = '1.6fr 1fr .9fr .9fr';

  return `<div style="display:flex;flex-direction:column;gap:22px">
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px">
      ${cartaoStat('Patrimônio bruto', brl(p.bruto), '')}
      ${cartaoStat('Passivos', `${p.passivos > 0 ? '– ' : ''}${brl(p.passivos)}`, p.passivos > 0 ? 'var(--red)' : '')}
      ${cartaoStat('Patrimônio líquido', brl(p.liquido), 'var(--green)')}
      ${cartaoStat('Ativos líquidos', brl(p.disponivel), '', 'disponíveis em pouco tempo')}
    </div>

    <div style="display:grid;grid-template-columns:340px 1fr;gap:22px">
      <div class="card" style="padding:26px;display:flex;align-items:center;justify-content:center">
        ${p.bruto > 0 ? `<svg viewBox="0 0 180 180" style="width:230px;height:230px;transform:rotate(-90deg)">
          ${fatias.map((s) => `<circle cx="90" cy="90" r="70" fill="none" stroke="${s.cor}" stroke-width="26" stroke-dasharray="${s.dash}" stroke-dashoffset="${s.offset}"></circle>`).join('')}
        </svg>` : vazio('Sem ativos cadastrados.')}
      </div>
      <div class="card" style="padding:26px;display:flex;flex-direction:column;gap:14px;justify-content:center">
        ${p.porClasse.map((c) => `<div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:7px">
            <span style="display:flex;align-items:center;gap:11px;font-size:14px"><span style="width:10px;height:10px;border-radius:3px;background:${c.cor}"></span>${esc(c.label)}</span>
            <span class="mono" style="font-size:14px;font-weight:600">${brl(c.valor)} <span style="color:var(--text-3);font-weight:400">· ${num1(c.participacao * 100)}%</span></span>
          </div>
          ${barra(c.participacao * 100, c.cor, 6)}
        </div>`).join('') || vazio('Cadastre seus ativos para ver a composição.')}
      </div>
    </div>

    <div class="card" style="overflow:hidden">
      <div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
        <div class="sec-title">Todos os ativos</div>${botaoAdicionar('add-ativo', 'Novo ativo')}
      </div>
      ${(d.ativos || []).length ? cabecalhoTabela(grid, [{ texto: 'Ativo' }, { texto: 'Valor', alinhar: 'right' }, { texto: 'Classe', alinhar: 'right' }, { texto: 'Conta', alinhar: 'right' }]) : ''}
      ${(d.ativos || []).map((a) => {
        const conta = (d.contas || []).find((c) => c.id === a.contaId);
        return linhaEditavel({
          grid,
          celulas: [
            `<span style="display:flex;align-items:center;gap:11px"><span style="width:9px;height:9px;border-radius:50%;background:${CLASSES[a.classe]?.cor || 'var(--gray)'}"></span>
              <span style="font-weight:500">${esc(a.nome)}</span>${a.ehReserva ? `<span style="font-size:10.5px;padding:2px 7px;border-radius:5px;background:${suave('green')};color:${cor('green')};font-weight:600">RESERVA</span>` : ''}</span>`,
            `<span class="mono" style="text-align:right;font-weight:500">${brl(a.valor)}</span>`,
            `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(CLASSES[a.classe]?.label || a.classe)}</span>`,
            `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(conta?.nome || '—')}</span>`,
          ],
        }, `edit-ativo:${a.id}`);
      }).join('')}
      ${!(d.ativos || []).length ? vazio('Nenhum ativo cadastrado.', botaoAdicionar('add-ativo', 'Novo ativo')) : ''}
    </div>
  </div>`;
}
