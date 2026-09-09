/* Blocos visuais reutilizados por todas as telas. */

import { esc, cor, suave } from './format.js';
import { ordemCategoria } from '../../shared/engine.js';

export const cartaoStat = (rotulo, valor, corValor, sub) => `
  <div class="stat">
    <div style="font-size:11.5px;color:var(--text-3)">${esc(rotulo)}</div>
    <div class="mono" style="font-size:25px;font-weight:600;margin-top:5px;${corValor ? `color:${corValor}` : ''}">${valor}</div>
    ${sub ? `<div style="font-size:11px;color:var(--text-3);margin-top:2px">${esc(sub)}</div>` : ''}
  </div>`;

export const tituloSecao = (texto, extra = '') => `
  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
    <div class="sec-title">${esc(texto)}</div>${extra}
  </div>`;

export const barra = (pctVal, corBarra, altura = 8) => `
  <div class="bar-track" style="height:${altura}px">
    <div class="bar-fill" style="width:${Math.max(0, Math.min(100, pctVal))}%;background:${corBarra}"></div>
  </div>`;

export const etiqueta = (texto, tom) => `
  <span style="display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:20px;font-size:12.5px;font-weight:600;background:${suave(tom)};color:${cor(tom)}">
    <span style="width:8px;height:8px;border-radius:50%;background:${cor(tom)}"></span>${esc(texto)}</span>`;

export const aviso = (rotulo, texto, tom = 'gold') => `
  <div style="padding:16px 18px;background:${suave(tom)};border:1px solid ${cor(tom)};border-radius:12px;display:flex;gap:12px;align-items:flex-start">
    <span class="mono" style="color:${cor(tom)};font-weight:600;font-size:11px;white-space:nowrap;margin-top:2px;letter-spacing:.06em">${esc(rotulo)}</span>
    <span style="font-size:13.5px;color:var(--text);line-height:1.55">${texto}</span>
  </div>`;

export const nota = (texto) => `
  <div style="padding:16px 18px;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;font-size:13.5px;color:var(--text-2);line-height:1.55">${texto}</div>`;

export const vazio = (texto, acao) => `
  <div style="padding:40px 24px;text-align:center;color:var(--text-3);font-size:13.5px;line-height:1.6">
    ${esc(texto)}${acao ? `<div style="margin-top:14px">${acao}</div>` : ''}
  </div>`;

/** Linha de tabela clicável — o clique abre o formulário de edição. */
export const linhaEditavel = (colunas, acao) => `
  <div class="linha" data-acao="${esc(acao)}" role="button" tabindex="0"
       style="display:grid;grid-template-columns:${colunas.grid};padding:14px 24px;border-bottom:1px solid var(--border);align-items:center;font-size:13.5px;cursor:pointer">
    ${colunas.celulas.join('')}
  </div>`;

export const cabecalhoTabela = (grid, titulos) => `
  <div style="display:grid;grid-template-columns:${grid};padding:14px 24px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3);font-weight:600;border-bottom:1px solid var(--border)">
    ${titulos.map((t) => `<span style="${t.alinhar ? `text-align:${t.alinhar}` : ''}">${esc(t.texto ?? t)}</span>`).join('')}
  </div>`;

export const rodapeTabela = (grid, celulas) => `
  <div style="display:grid;grid-template-columns:${grid};padding:16px 24px;align-items:center;background:var(--surface-2)">${celulas.join('')}</div>`;

/** Anel de progresso com número no centro. */
export const anel = (pctVal, tom, raio = 70, largura = 18, tamanho = 200, centro) => {
  const C = 2 * Math.PI * raio;
  const preenchido = Math.max(0, Math.min(1, pctVal)) * C;
  const vb = raio * 2 + largura * 2 + 4;
  const c = vb / 2;
  return `<div style="position:relative;display:flex;align-items:center;justify-content:center">
    <svg viewBox="0 0 ${vb} ${vb}" style="width:${tamanho}px;height:${tamanho}px;transform:rotate(-90deg)">
      <circle cx="${c}" cy="${c}" r="${raio}" fill="none" stroke="var(--bg-2)" stroke-width="${largura}"></circle>
      <circle class="dash-anim" cx="${c}" cy="${c}" r="${raio}" fill="none" stroke="${cor(tom)}" stroke-width="${largura}"
              stroke-linecap="round" stroke-dasharray="${preenchido.toFixed(1)} ${(C - preenchido).toFixed(1)}"></circle>
    </svg>
    <div style="position:absolute;text-align:center">${centro}</div>
  </div>`;
};

/** Grupo de botões-pílula mutuamente exclusivos. */
export const pilulas = (itens, ativo, acaoPrefixo, tom = 'teal') =>
  itens.map((it) => {
    const valor = it.valor ?? it;
    const rotulo = it.label ?? it;
    const on = String(valor) === String(ativo);
    return `<button class="pillbtn" data-acao="${acaoPrefixo}:${valor}"
      style="padding:8px 14px;border-radius:9px;border:1px solid ${on ? cor(tom) : 'var(--border-2)'};background:${on ? suave(tom) : 'transparent'};color:${on ? cor(tom) : 'var(--text-2)'};font-size:12.5px">${esc(rotulo)}</button>`;
  }).join('');

/** Controle deslizante com rótulo e valor formatado. */
export const deslizante = (rotulo, valor, acao, min, max, passo, formatar) => `
  <div>
    <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:10px">
      <span style="color:var(--text-2)">${esc(rotulo)}</span>
      <span class="mono" data-valor-de="${acao}" style="font-weight:600">${formatar(valor)}</span>
    </div>
    <input type="range" min="${min}" max="${max}" step="${passo}" value="${valor}" data-deslizante="${acao}" style="width:100%">
  </div>`;

/**
 * Atribui cor por IDENTIDADE da categoria, não por posição no ranking: as
 * cores saem na ordem canônica de CATEGORIAS, então "Alimentação" não troca
 * de cor só porque num mês gastou-se mais com ela. Acima de `max` categorias
 * o restante vira "Outras" em cinza neutro — a paleta tem 5 slots e não cicla.
 */
export function paletaDeCategorias(itens, max = 5) {
  const principais = itens.slice(0, max);
  const canonica = [...principais].sort((a, b) => ordemCategoria(a.categoria) - ordemCategoria(b.categoria));
  const mapa = new Map(canonica.map((c, i) => [c.categoria, `var(--cat-${i + 1})`]));

  const series = principais.map((c) => ({ ...c, cor: mapa.get(c.categoria) }));
  const resto = itens.slice(max);
  if (resto.length) {
    const total = itens.reduce((s, c) => s + c.valor, 0);
    const valor = resto.reduce((s, c) => s + c.valor, 0);
    series.push({
      categoria: 'Outras', valor, cor: 'var(--cat-outras)', agrupada: true,
      quantidade: resto.reduce((s, c) => s + (c.quantidade || 0), 0),
      participacao: total > 0 ? valor / total : 0,
      dentro: resto.map((c) => c.categoria),
    });
  }
  return { series, cor: (categoria) => mapa.get(categoria) || 'var(--cat-outras)' };
}

/**
 * Barra de bullet: o preenchimento é o REALIZADO, a marca vertical é o
 * PLANEJADO. Uma barra que passa da marca estourou o orçamento — dá para ler
 * sem legenda, e sem empilhar duas barras que viram um borrão.
 */
export const barraBullet = (realizado, planejado, corBarra) => {
  const teto = Math.max(realizado, planejado) * 1.12 || 1;
  const estourou = planejado > 0 && realizado > planejado;
  return `<div style="position:relative;height:10px;margin:2px 0">
    <div style="position:absolute;inset:0;border-radius:5px;background:var(--bg-2)"></div>
    <div class="bar-fill" style="position:absolute;top:0;left:0;height:10px;width:${Math.min(100, realizado / teto * 100)}%;border-radius:5px;background:${estourou ? cor('red') : corBarra}"></div>
    ${planejado > 0 ? `<div style="position:absolute;top:-3px;left:${Math.min(100, planejado / teto * 100)}%;width:2px;height:16px;border-radius:1px;background:var(--text)"></div>` : ''}
  </div>`;
};
