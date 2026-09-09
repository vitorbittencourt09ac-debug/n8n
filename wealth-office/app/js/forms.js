/* ============================================================================
   FORMULÁRIO MODAL GENÉRICO
   Um único componente cobre renda, despesa, ativo, passivo, meta e conta.
   Cada tela só descreve os campos; validação e persistência ficam aqui.
   ========================================================================== */

import { esc } from './format.js';

let aoFechar = null;

const ALVO = () => document.getElementById('modal');

export function fecharFormulario() {
  const alvo = ALVO();
  if (alvo) alvo.innerHTML = '';
  document.removeEventListener('keydown', teclaEscape);
  aoFechar = null;
}

function teclaEscape(e) {
  if (e.key === 'Escape') fecharFormulario();
}

function campoHTML(campo, valor) {
  const base = 'width:100%;background:var(--bg-2);border:1px solid var(--border-2);border-radius:10px;padding:11px 13px;color:var(--text);font-family:var(--font-ui);font-size:14px;outline:none';
  const id = `campo-${campo.chave}`;

  if (campo.tipo === 'select') {
    return `<select id="${id}" data-campo="${campo.chave}" style="${base};font-family:var(--font-ui)">
      ${campo.opcoes.map((o) => `<option value="${esc(o.valor)}" ${String(o.valor) === String(valor) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>`;
  }

  if (campo.tipo === 'checkbox') {
    return `<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13.5px;color:var(--text-2)">
      <input type="checkbox" id="${id}" data-campo="${campo.chave}" ${valor ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--green);cursor:pointer">
      <span>${esc(campo.textoCheck || campo.label)}</span></label>`;
  }

  if (campo.tipo === 'data') {
    return `<input type="date" id="${id}" data-campo="${campo.chave}" value="${esc(valor ?? '')}" style="${base};font-family:var(--font-mono)">`;
  }

  if (campo.tipo === 'mes') {
    return `<input type="month" id="${id}" data-campo="${campo.chave}" value="${esc(valor ?? '')}" style="${base};font-family:var(--font-mono)">`;
  }

  if (campo.tipo === 'numero') {
    return `<div style="display:flex;align-items:center;gap:8px;background:var(--bg-2);border:1px solid var(--border-2);border-radius:10px;padding:0 13px">
      ${campo.prefixo ? `<span class="mono" style="color:var(--text-3);font-size:13px">${esc(campo.prefixo)}</span>` : ''}
      <input type="number" id="${id}" data-campo="${campo.chave}" value="${valor ?? ''}" step="${campo.passo ?? '0.01'}" ${campo.min !== undefined ? `min="${campo.min}"` : ''}
        style="flex:1;background:none;border:none;outline:none;color:var(--text);font-family:var(--font-mono);font-size:15px;padding:11px 0">
      ${campo.sufixo ? `<span class="mono" style="color:var(--text-3);font-size:13px">${esc(campo.sufixo)}</span>` : ''}
    </div>`;
  }

  return `<input type="text" id="${id}" data-campo="${campo.chave}" value="${esc(valor ?? '')}" placeholder="${esc(campo.placeholder || '')}" style="${base}">`;
}

/**
 * @param {object} cfg
 * @param {string} cfg.titulo
 * @param {Array}  cfg.campos    lista de descritores de campo
 * @param {object} cfg.valores   valores atuais (vazio = criação)
 * @param {Function} cfg.aoSalvar recebe o objeto com os valores lidos
 * @param {Function} [cfg.aoExcluir] quando presente, mostra o botão de excluir
 */
export function abrirFormulario({ titulo, subtitulo, campos, valores = {}, aoSalvar, aoExcluir }) {
  const alvo = ALVO();
  if (!alvo) return;

  alvo.innerHTML = `
    <div data-fundo style="position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);z-index:50;display:flex;align-items:center;justify-content:center;padding:24px;animation:fade .18s var(--ease)">
      <div role="dialog" aria-modal="true" style="background:var(--surface);border:1px solid var(--border-2);border-radius:18px;width:min(520px,100%);max-height:88vh;overflow-y:auto;box-shadow:0 24px 64px rgba(0,0,0,.4)">
        <div style="padding:24px 26px 6px">
          <div style="font-size:19px;font-weight:700;letter-spacing:-.01em">${esc(titulo)}</div>
          ${subtitulo ? `<div style="font-size:13px;color:var(--text-2);margin-top:4px;line-height:1.45">${esc(subtitulo)}</div>` : ''}
        </div>
        <div style="padding:18px 26px;display:flex;flex-direction:column;gap:16px">
          ${campos.map((c) => `<div>
            ${c.tipo === 'checkbox' ? '' : `<div style="font-size:12px;color:var(--text-3);margin-bottom:7px;font-weight:500">${esc(c.label)}</div>`}
            ${campoHTML(c, valores[c.chave])}
            ${c.ajuda ? `<div style="font-size:11.5px;color:var(--text-3);margin-top:6px;line-height:1.45">${esc(c.ajuda)}</div>` : ''}
          </div>`).join('')}
          <div data-erro style="display:none;font-size:13px;color:var(--red);background:var(--red-soft);border:1px solid var(--red);border-radius:9px;padding:10px 12px"></div>
        </div>
        <div style="padding:6px 26px 24px;display:flex;gap:10px;align-items:center">
          ${aoExcluir ? `<button data-excluir class="pillbtn" style="background:transparent;border:1px solid var(--red);color:var(--red);padding:11px 16px;border-radius:10px;font-size:13px">Excluir</button>` : ''}
          <div style="flex:1"></div>
          <button data-cancelar class="pillbtn" style="background:transparent;border:1px solid var(--border-2);color:var(--text-2);padding:11px 18px;border-radius:10px;font-size:13.5px">Cancelar</button>
          <button data-salvar class="pillbtn" style="background:var(--green);border:none;color:#fff;padding:11px 22px;border-radius:10px;font-size:13.5px">Salvar</button>
        </div>
      </div>
    </div>`;

  const erroEl = alvo.querySelector('[data-erro]');
  const mostrarErro = (msg) => { erroEl.textContent = msg; erroEl.style.display = 'block'; };

  const ler = () => {
    const saida = { ...valores };
    for (const c of campos) {
      const el = alvo.querySelector(`[data-campo="${c.chave}"]`);
      if (!el) continue;
      if (c.tipo === 'checkbox') saida[c.chave] = el.checked;
      else if (c.tipo === 'numero') saida[c.chave] = el.value === '' ? null : Number(el.value);
      else saida[c.chave] = el.value.trim() === '' ? null : el.value.trim();
    }
    return saida;
  };

  alvo.querySelector('[data-salvar]').onclick = () => {
    const valoresLidos = ler();
    for (const c of campos) {
      const v = valoresLidos[c.chave];
      if (c.obrigatorio && (v === null || v === '' || (c.tipo === 'numero' && Number.isNaN(v)))) {
        return mostrarErro(`Preencha o campo "${c.label}".`);
      }
      if (c.tipo === 'numero' && v !== null && c.min !== undefined && v < c.min) {
        return mostrarErro(`"${c.label}" não pode ser menor que ${c.min}.`);
      }
    }
    fecharFormulario();
    aoSalvar(valoresLidos);
  };

  alvo.querySelector('[data-cancelar]').onclick = fecharFormulario;
  alvo.querySelector('[data-fundo]').onclick = (e) => { if (e.target === e.currentTarget) fecharFormulario(); };
  const btnExcluir = alvo.querySelector('[data-excluir]');
  if (btnExcluir) {
    btnExcluir.onclick = () => {
      if (btnExcluir.dataset.confirmando) { fecharFormulario(); aoExcluir(); return; }
      btnExcluir.dataset.confirmando = '1';
      btnExcluir.textContent = 'Confirmar exclusão';
      btnExcluir.style.background = 'var(--red)';
      btnExcluir.style.color = '#fff';
    };
  }

  document.addEventListener('keydown', teclaEscape);
  const primeiro = alvo.querySelector('input,select');
  if (primeiro) primeiro.focus();
}

/** Botão padrão "adicionar" usado nos cabeçalhos das tabelas. */
export const botaoAdicionar = (acao, texto = 'Adicionar') =>
  `<button class="pillbtn" data-acao="${acao}" style="background:var(--surface-2);border:1px solid var(--border-2);color:var(--text-2);padding:8px 14px;border-radius:9px;font-size:12.5px">+ ${esc(texto)}</button>`;
