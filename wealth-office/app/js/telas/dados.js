/* Meus Dados — o centro de cadastro. Aqui os números deixam de ser código
   e passam a ser seus, editáveis, exportáveis e recuperáveis. */

import { getDados, ui } from '../store.js';
import { brl, num1, esc, cor } from '../format.js';
import { tituloSecao, nota, vazio, linhaEditavel, cabecalhoTabela, pilulas } from '../ui.js';
import { botaoAdicionar } from '../forms.js';
import { mesLabel, CLASSES } from '../../../shared/engine.js';

const ABAS = [
  { valor: 'rendas', label: 'Rendas' }, { valor: 'despesas', label: 'Despesas' },
  { valor: 'ativos', label: 'Ativos' }, { valor: 'passivos', label: 'Dívidas' },
  { valor: 'metas', label: 'Metas' }, { valor: 'contas', label: 'Contas' },
];

export function telaDados() {
  const d = getDados();
  const aba = ui.abaDados;

  return `<div style="display:flex;flex-direction:column;gap:22px">
    <div class="card" style="padding:22px 26px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap">
      <div>
        <div style="font-size:15px;font-weight:600">Premissas e perfil</div>
        <div style="font-size:13px;color:var(--text-2);margin-top:4px;line-height:1.5">
          Reserva de ${d.premissas.reservaMeses} meses · rentabilidade ${num1(d.premissas.rentabilidadeAA)}% a.a. ·
          inflação ${num1(d.premissas.inflacaoAA)}% a.a. · meta patrimonial ${brl(d.perfil?.metaPatrimonial || 0)}
        </div>
      </div>
      <button class="pillbtn" data-acao="premissas" style="background:var(--surface-2);border:1px solid var(--border-2);color:var(--text);padding:10px 18px;border-radius:10px;font-size:13px">Editar premissas</button>
    </div>

    <div style="display:flex;gap:8px;flex-wrap:wrap">${pilulas(ABAS, aba, 'aba-dados', 'green')}</div>

    <div class="card" style="overflow:hidden">${conteudoAba(d, aba)}</div>

    <div class="card" style="padding:22px 26px">
      ${tituloSecao('Backup e portabilidade')}
      <div style="font-size:13.5px;color:var(--text-2);line-height:1.6;margin:12px 0 16px">
        Seus dados ficam apenas no armazenamento local deste navegador — não sobem para nenhum servidor.
        Isso significa privacidade total, mas também que limpar os dados do navegador apaga tudo. Exporte com regularidade.
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="pillbtn" data-acao="exportar" style="background:var(--green);border:none;color:#fff;padding:11px 20px;border-radius:10px;font-size:13.5px">Exportar JSON</button>
        <button class="pillbtn" data-acao="importar" style="background:var(--surface-2);border:1px solid var(--border-2);color:var(--text);padding:11px 20px;border-radius:10px;font-size:13.5px">Importar JSON</button>
        <div style="flex:1"></div>
        <button class="pillbtn" data-acao="restaurar" style="background:transparent;border:1px solid var(--red);color:var(--red);padding:11px 20px;border-radius:10px;font-size:13.5px">Restaurar dados iniciais</button>
      </div>
      <input type="file" id="arquivoImport" accept="application/json" style="display:none">
    </div>
  </div>`;
}

function cabecalho(titulo, acaoAdicionar, rotulo) {
  return `<div style="padding:18px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border)">
    <div class="sec-title">${esc(titulo)}</div>${botaoAdicionar(acaoAdicionar, rotulo)}
  </div>`;
}

function conteudoAba(d, aba) {
  if (aba === 'rendas') {
    const grid = '2fr 1fr 1.2fr';
    const itens = d.rendas || [];
    return cabecalho('Fontes de renda', 'add-renda', 'Nova renda')
      + (itens.length ? cabecalhoTabela(grid, [{ texto: 'Fonte' }, { texto: 'Valor mensal', alinhar: 'right' }, { texto: 'Vigência', alinhar: 'right' }]) : '')
      + itens.map((x) => linhaEditavel({ grid, celulas: [
        `<span style="font-weight:500">${esc(x.nome)}${x.obs ? `<span style="color:var(--text-3);font-size:12px"> · ${esc(x.obs)}</span>` : ''}</span>`,
        `<span class="mono" style="text-align:right;font-weight:600;color:var(--green)">${brl(x.valor)}</span>`,
        `<span style="text-align:right;font-size:12.5px;color:${x.fim ? 'var(--gold)' : 'var(--text-2)'}">${x.fim ? `até ${esc(mesLabel(x.fim))}` : 'contínua'}</span>`,
      ] }, `edit-renda:${x.id}`)).join('')
      + (itens.length ? '' : vazio('Nenhuma renda cadastrada. Comece por aqui — sem renda, nenhum cálculo do app funciona.', botaoAdicionar('add-renda', 'Nova renda')));
  }

  if (aba === 'despesas') {
    const grid = '2fr 1fr 1fr 1.2fr';
    const itens = d.despesas || [];
    return cabecalho('Despesas recorrentes', 'add-despesa', 'Nova despesa')
      + (itens.length ? cabecalhoTabela(grid, [{ texto: 'Despesa' }, { texto: 'Valor', alinhar: 'right' }, { texto: 'Categoria', alinhar: 'right' }, { texto: 'Vigência', alinhar: 'right' }]) : '')
      + itens.map((x) => linhaEditavel({ grid, celulas: [
        `<span style="font-weight:500">${esc(x.nome)}</span>`,
        `<span class="mono" style="text-align:right;font-weight:600">${brl(x.valor)}</span>`,
        `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(x.categoria || '—')}</span>`,
        `<span style="text-align:right;font-size:12.5px;color:${x.fim ? 'var(--gold)' : 'var(--text-2)'}">${x.fim ? `até ${esc(mesLabel(x.fim))}` : 'contínua'}</span>`,
      ] }, `edit-despesa:${x.id}`)).join('')
      + (itens.length ? '' : vazio('Nenhuma despesa cadastrada.', botaoAdicionar('add-despesa', 'Nova despesa')));
  }

  if (aba === 'ativos') {
    const grid = '2fr 1fr 1.2fr 1fr';
    const itens = d.ativos || [];
    return cabecalho('Ativos', 'add-ativo', 'Novo ativo')
      + (itens.length ? cabecalhoTabela(grid, [{ texto: 'Ativo' }, { texto: 'Valor', alinhar: 'right' }, { texto: 'Classe', alinhar: 'right' }, { texto: 'Rent. a.a.', alinhar: 'right' }]) : '')
      + itens.map((x) => linhaEditavel({ grid, celulas: [
        `<span style="display:flex;align-items:center;gap:10px"><span style="width:9px;height:9px;border-radius:50%;background:${CLASSES[x.classe]?.cor || 'var(--gray)'}"></span><span style="font-weight:500">${esc(x.nome)}</span>${x.ehReserva ? '<span style="font-size:10.5px;color:var(--green);font-weight:600">RESERVA</span>' : ''}</span>`,
        `<span class="mono" style="text-align:right;font-weight:600">${brl(x.valor)}</span>`,
        `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(CLASSES[x.classe]?.label || x.classe)}</span>`,
        `<span class="mono" style="text-align:right;color:var(--text-2)">${x.rentAA ? `${num1(x.rentAA)}%` : '—'}</span>`,
      ] }, `edit-ativo:${x.id}`)).join('')
      + (itens.length ? '' : vazio('Nenhum ativo cadastrado.', botaoAdicionar('add-ativo', 'Novo ativo')));
  }

  if (aba === 'passivos') {
    const grid = '2fr 1fr 1fr 1.2fr';
    const itens = d.passivos || [];
    return cabecalho('Dívidas com saldo devedor', 'add-passivo', 'Nova dívida')
      + (itens.length ? cabecalhoTabela(grid, [{ texto: 'Dívida' }, { texto: 'Saldo', alinhar: 'right' }, { texto: 'Parcela', alinhar: 'right' }, { texto: 'Quitação', alinhar: 'right' }]) : '')
      + itens.map((x) => linhaEditavel({ grid, celulas: [
        `<span style="font-weight:500">${esc(x.nome)}${x.jurosAM ? `<span style="color:var(--red);font-size:12px"> · ${num1(x.jurosAM)}% a.m.</span>` : ''}</span>`,
        `<span class="mono" style="text-align:right;font-weight:600;color:var(--red)">${brl(x.saldo)}</span>`,
        `<span class="mono" style="text-align:right">${brl(x.parcela)}</span>`,
        `<span style="text-align:right;font-size:12.5px;color:var(--gold)">${x.fim ? esc(mesLabel(x.fim)) : 'sem prazo'}</span>`,
      ] }, `edit-passivo:${x.id}`)).join('')
      + (itens.length ? '' : vazio('Nenhuma dívida cadastrada.', botaoAdicionar('add-passivo', 'Nova dívida')));
  }

  if (aba === 'metas') {
    const grid = '2fr 1fr 1fr 1fr .8fr';
    const itens = d.metas || [];
    return cabecalho('Metas financeiras', 'add-meta', 'Nova meta')
      + (itens.length ? cabecalhoTabela(grid, [{ texto: 'Meta' }, { texto: 'Alvo', alinhar: 'right' }, { texto: 'Acumulado', alinhar: 'right' }, { texto: 'Prazo', alinhar: 'right' }, { texto: 'Prior.', alinhar: 'right' }]) : '')
      + itens.map((x) => linhaEditavel({ grid, celulas: [
        `<span style="display:flex;align-items:center;gap:10px"><span style="width:9px;height:9px;border-radius:50%;background:${cor(x.cor || 'teal')}"></span><span style="font-weight:500">${esc(x.nome)}</span></span>`,
        `<span class="mono" style="text-align:right;font-weight:600">${brl(x.alvo)}</span>`,
        `<span class="mono" style="text-align:right;color:var(--text-2)">${brl(x.acumulado)}</span>`,
        `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${x.prazo ? esc(mesLabel(x.prazo)) : 'sem prazo'}</span>`,
        `<span class="mono" style="text-align:right;color:var(--text-3)">${x.prioridade ?? 3}</span>`,
      ] }, `edit-meta:${x.id}`)).join('')
      + (itens.length ? '' : vazio('Nenhuma meta cadastrada.', botaoAdicionar('add-meta', 'Nova meta')));
  }

  const grid = '2fr 1fr 1fr';
  const itens = d.contas || [];
  return cabecalho('Contas e instituições', 'add-conta', 'Nova conta')
    + (itens.length ? cabecalhoTabela(grid, [{ texto: 'Conta' }, { texto: 'Tipo', alinhar: 'right' }, { texto: 'Ativos', alinhar: 'right' }]) : '')
    + itens.map((x) => linhaEditavel({ grid, celulas: [
      `<span style="display:flex;align-items:center;gap:10px"><span style="width:9px;height:9px;border-radius:50%;background:${esc(x.cor || '#7e8d87')}"></span><span style="font-weight:500">${esc(x.nome)}</span></span>`,
      `<span style="text-align:right;font-size:12.5px;color:var(--text-2)">${esc(x.tipo || '—')}</span>`,
      `<span class="mono" style="text-align:right;color:var(--text-2)">${(d.ativos || []).filter((a) => a.contaId === x.id).length}</span>`,
    ] }, `edit-conta:${x.id}`)).join('')
    + (itens.length ? '' : vazio('Nenhuma conta cadastrada.', botaoAdicionar('add-conta', 'Nova conta')));
}
