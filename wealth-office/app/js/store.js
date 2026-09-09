/* ============================================================================
   ESTADO — dados financeiros persistidos + estado efêmero de interface.
   Os dados vivem no localStorage do navegador: ficam na sua máquina,
   não sobem para lugar nenhum, e sobrevivem a recarregar a página.
   ========================================================================== */

import { seedClone, VERSAO_DADOS } from '../../shared/seed.js';
import { patrimonio, mesAtual } from '../../shared/engine.js';

const CHAVE_DADOS = 'wealth-office:dados';
const CHAVE_UI = 'wealth-office:ui';

let dados = carregar();
const inscritos = [];

function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE_DADOS);
    if (!bruto) return seedClone();
    const salvo = JSON.parse(bruto);
    if (salvo.versao !== VERSAO_DADOS) return migrar(salvo);
    return salvo;
  } catch {
    return seedClone();
  }
}

/** Versões futuras entram aqui; por ora, dado antigo volta ao ponto de partida. */
function migrar(salvo) {
  const base = seedClone();
  return { ...base, ...salvo, versao: VERSAO_DADOS };
}

export const getDados = () => dados;

export function salvar() {
  try {
    localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados));
  } catch (e) {
    console.warn('Não foi possível salvar localmente:', e);
  }
}

/** Altera os dados, persiste e redesenha. Todo caminho de escrita passa aqui. */
export function mutar(fn) {
  fn(dados);
  registrarHistorico();
  salvar();
  notificar();
}

export function substituirDados(novos) {
  dados = novos;
  salvar();
  notificar();
}

export function restaurarPadrao() {
  dados = seedClone();
  salvar();
  notificar();
}

/** Mantém o gráfico de evolução vivo: carimba o patrimônio do mês corrente. */
function registrarHistorico() {
  const mes = mesAtual();
  const bruto = patrimonio(dados).bruto;
  dados.historico = dados.historico || [];
  const existente = dados.historico.find((h) => h.mes === mes);
  if (existente) existente.patrimonio = bruto;
  else dados.historico.push({ mes, patrimonio: bruto });
  dados.historico.sort((a, b) => a.mes.localeCompare(b.mes));
  if (dados.historico.length > 120) dados.historico = dados.historico.slice(-120);
}

/* --------------------------------------------------- estado de interface -- */

export const ui = {
  tela: 'panorama',
  tema: 'dark',
  reservaMeses: null,        // null = usa a premissa salva
  projHorizonte: 10,
  projAporte: null,          // null = usa o superávit calculado
  projRent: null,
  projCrescimento: null,
  compraValor: 500,
  compraMetodo: 'avista',
  compraParcelas: 12,
  compraJuros: 0,
  mensagens: [],
  entradaIA: '',
  carregandoIA: false,
  iaDisponivel: null,
  abaDados: 'rendas',
  mesLancamentos: null,        // null = mês corrente
};

try {
  Object.assign(ui, JSON.parse(localStorage.getItem(CHAVE_UI) || '{}'));
  ui.mensagens = []; ui.carregandoIA = false; ui.entradaIA = '';
} catch { /* preferências ausentes — segue com os padrões */ }

export function setUI(patch) {
  Object.assign(ui, typeof patch === 'function' ? patch(ui) : patch);
  try {
    const { tela, tema, reservaMeses, projHorizonte, abaDados } = ui;
    localStorage.setItem(CHAVE_UI, JSON.stringify({ tela, tema, reservaMeses, projHorizonte, abaDados }));
  } catch { /* ignora indisponibilidade do storage */ }
  notificar();
}

/* ------------------------------------------------------------ assinatura -- */

export const assinar = (cb) => inscritos.push(cb);
export const notificar = () => inscritos.forEach((cb) => cb());

/** Id curto e legível para novos registros. */
export const novoId = (prefixo) => `${prefixo}${Date.now().toString(36)}${Math.floor(Math.random() * 1e3).toString(36)}`;
