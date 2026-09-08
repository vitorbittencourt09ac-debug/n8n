/* Formatação em pt-BR — um único lugar para números, moeda e escape. */

export const num  = (n) => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num1 = (n) => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const num0 = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
export const brl  = (n) => `R$ ${num(n)}`;
export const pct  = (n, casas = 0) => `${(Number(n) * 100).toFixed(casas).replace('.', ',')}%`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]
));

const COR  = { green: 'var(--green)', yellow: 'var(--yellow)', red: 'var(--red)', teal: 'var(--teal)', gold: 'var(--gold)', gray: 'var(--gray)' };
const SUAVE = { green: 'var(--green-soft)', yellow: 'var(--yellow-soft)', red: 'var(--red-soft)', teal: 'var(--teal-soft)', gold: 'var(--gold-soft)', gray: 'var(--surface-2)' };

export const cor   = (c) => COR[c] || 'var(--text-2)';
export const suave = (c) => SUAVE[c] || 'var(--surface-2)';

/** Verde quando é bom, vermelho quando é ruim — segundo o próprio valor. */
export const tomPorNota = (n) => (n >= 70 ? 'green' : n >= 40 ? 'yellow' : 'red');
