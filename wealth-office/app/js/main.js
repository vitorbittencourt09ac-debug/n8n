/* ============================================================================
   SHELL — navegação, render e roteamento de eventos.
   Todo clique passa por um único delegador: as telas só declaram data-acao.
   ========================================================================== */

import { getDados, ui, setUI, mutar, assinar, substituirDados, restaurarPadrao } from './store.js';
import { brl, num1, esc, cor } from './format.js';
import { fecharFormulario } from './forms.js';
import { FORMULARIOS, formPremissas } from './registros.js';
import { perguntar, verificarStatusIA } from './ai.js';
import { patrimonio, fluxo } from '../../shared/engine.js';

import { telaPanorama } from './telas/panorama.js';
import { telaContas, telaCompromissos, telaReserva, telaCarteira, telaPatrimonio } from './telas/balanco.js';
import { telaLancamentos } from './telas/lancamentos.js';
import { telaMetas, telaPlanejamento, telaProjecao, telaDecisao } from './telas/estrategia.js';
import { telaAssessor } from './telas/assessor.js';
import { telaDados } from './telas/dados.js';

/* ------------------------------------------------------------- navegação -- */

const NAV = [
  { grupo: 'Panorama', itens: [['panorama', 'Visão Geral', 'green']] },
  { grupo: 'Dia a dia', itens: [['lancamentos', 'Lançamentos', 'green']] },
  { grupo: 'Balanço', itens: [
    ['contas', 'Contas', 'teal'], ['compromissos', 'Despesas & Dívidas', 'red'],
    ['reserva', 'Reserva de Emergência', 'teal'], ['carteira', 'Carteira', 'green'], ['patrimonio', 'Patrimônio', 'gold'],
  ] },
  { grupo: 'Estratégia', itens: [
    ['metas', 'Metas', 'gold'], ['planejamento', 'Planejamento', 'teal'],
    ['projecao', 'Projeção Futura', 'gold'], ['decisao', 'Central de Decisões', 'green'], ['assessor', 'Meu Assessor IA', 'green'],
  ] },
  { grupo: 'Configuração', itens: [['dados', 'Meus Dados', 'gray']] },
];

const TITULOS = {
  panorama: ['Visão Geral', 'Sua situação patrimonial consolidada'],
  lancamentos: ['Lançamentos', 'O que entrou e saiu de fato — orçamento contra realidade'],
  contas: ['Contas Bancárias', 'Saldos e liquidez consolidados'],
  compromissos: ['Despesas & Dívidas', 'Tudo que sai do seu caixa todo mês'],
  reserva: ['Reserva de Emergência', 'Sua cobertura para imprevistos'],
  carteira: ['Carteira de Investimentos', 'Alocação e rentabilidade'],
  patrimonio: ['Patrimônio', 'Composição de ativos e passivos'],
  metas: ['Metas Financeiras', 'Objetivos, progresso e previsão real'],
  planejamento: ['Planejamento Financeiro', 'Diagnóstico e plano de sequência'],
  projecao: ['Projeção Futura', 'Simulação de crescimento patrimonial'],
  decisao: ['Central de Decisões', 'Avalie o impacto de uma compra'],
  assessor: ['Meu Assessor Financeiro', 'Análise gerada por IA sobre seus números'],
  dados: ['Meus Dados', 'Cadastros, premissas e backup'],
};

const TELAS = {
  panorama: telaPanorama, lancamentos: telaLancamentos, contas: telaContas, compromissos: telaCompromissos,
  reserva: telaReserva, carteira: telaCarteira, patrimonio: telaPatrimonio,
  metas: telaMetas, planejamento: telaPlanejamento, projecao: telaProjecao,
  decisao: telaDecisao, assessor: telaAssessor, dados: telaDados,
};

/* ------------------------------------------------------------- formatação - */

const FORMATADORES = {
  projAporte: brl, projRent: (v) => `${num1(v)}%`, projCrescimento: (v) => `${num1(v)}%`,
  compraParcelas: (v) => `${v}x`, compraJuros: (v) => `${num1(v)}%`,
};

/* ----------------------------------------------------------------- render - */

function render() {
  const raiz = document.getElementById('root');
  const tela = TELAS[ui.tela] ? ui.tela : 'panorama';
  const [titulo, subtitulo] = TITULOS[tela];
  const d = getDados();
  const p = patrimonio(d);
  const f = fluxo(d);

  document.documentElement.setAttribute('data-theme', ui.tema);
  raiz.setAttribute('data-theme', ui.tema);

  const menu = NAV.map((g) => `<div style="margin-top:14px">
    <div style="font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:var(--text-3);font-weight:600;padding:0 8px 8px">${esc(g.grupo)}</div>
    ${g.itens.map(([id, rotulo, c]) => {
      const ativo = tela === id;
      return `<button class="navbtn" data-acao="nav:${id}" style="font-weight:${ativo ? '600' : '500'};color:${ativo ? 'var(--text)' : 'var(--text-2)'};background:${ativo ? 'var(--surface)' : 'transparent'}">
        <span style="width:7px;height:7px;border-radius:50%;flex:none;background:${ativo ? cor(c) : 'var(--text-3)'}"></span><span>${esc(rotulo)}</span></button>`;
    }).join('')}
  </div>`).join('');

  raiz.innerHTML = `
    <aside style="width:252px;flex:none;background:var(--bg-2);border-right:1px solid var(--border);padding:22px 16px;display:flex;flex-direction:column;gap:6px;position:sticky;top:0;height:100vh;overflow-y:auto">
      <div style="display:flex;align-items:center;gap:11px;padding:4px 8px 20px">
        <div class="mono" style="width:34px;height:34px;border-radius:9px;background:linear-gradient(140deg,var(--green),var(--teal));display:flex;align-items:center;justify-content:center;font-weight:600;color:#fff;font-size:15px">W</div>
        <div style="line-height:1.15">
          <div style="font-weight:700;font-size:15px;letter-spacing:-.01em">Wealth Office</div>
          <div style="font-size:11px;color:var(--text-3);letter-spacing:.04em">${esc(d.perfil?.nome || 'Gestão Patrimonial')}</div>
        </div>
      </div>
      ${menu}
      <div style="margin-top:auto;padding:14px 8px 4px;border-top:1px solid var(--border);font-size:11px;color:var(--text-3);line-height:1.55">
        Saldo do mês<br><span class="mono" style="color:${f.superavit >= 0 ? 'var(--green)' : 'var(--red)'};font-size:13px">${brl(f.superavit)}</span>
      </div>
    </aside>

    <main style="flex:1;min-width:0;display:flex;flex-direction:column">
      <header style="display:flex;align-items:center;justify-content:space-between;gap:20px;padding:22px 34px;border-bottom:1px solid var(--border);background:var(--bg);position:sticky;top:0;z-index:5">
        <div>
          <div style="font-size:23px;font-weight:700;letter-spacing:-.02em">${esc(titulo)}</div>
          <div style="font-size:13px;color:var(--text-2);margin-top:2px">${esc(subtitulo)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:14px">
          <div style="text-align:right;line-height:1.2">
            <div style="font-size:11px;color:var(--text-3);letter-spacing:.04em;text-transform:uppercase">Patrimônio Líquido</div>
            <div class="mono" style="font-weight:600;font-size:16px;color:var(--green)">${brl(p.liquido)}</div>
          </div>
          <button class="pillbtn" data-acao="tema" style="display:flex;align-items:center;gap:7px;background:var(--surface);border:1px solid var(--border-2);color:var(--text-2);padding:9px 14px;border-radius:10px;font-size:12.5px">${ui.tema === 'dark' ? '☼ Tema claro' : '☾ Tema escuro'}</button>
        </div>
      </header>
      <div id="content" style="padding:30px 34px 60px;overflow-x:hidden">${TELAS[tela]()}</div>
    </main>`;

  ligarEventos();
}

/* ------------------------------------------------------------- ações ------ */

function executarAcao(acao) {
  const [nome, arg] = acao.split(':');

  switch (nome) {
    case 'nav': return setUI({ tela: arg });
    case 'tema': return setUI({ tema: ui.tema === 'dark' ? 'light' : 'dark' });
    case 'reserva-meses': return setUI({ reservaMeses: Number(arg) });
    case 'horizonte': return setUI({ projHorizonte: Number(arg) });
    case 'compra-metodo': return setUI({ compraMetodo: arg });
    case 'aba-dados': return setUI({ abaDados: arg });
    case 'mes-lanc': return setUI({ mesLancamentos: arg });
    case 'premissas': return formPremissas();
    case 'limpar-chat': return setUI({ mensagens: [] });
    case 'proj-reset': return setUI({ projAporte: null, projRent: null, projCrescimento: null });
    case 'exportar': return exportar();
    case 'importar': return document.getElementById('arquivoImport')?.click();
    case 'restaurar':
      if (confirm('Isto apaga todos os seus dados e volta aos valores iniciais. Exporte um backup antes se quiser preservá-los. Continuar?')) restaurarPadrao();
      return;
    default: break;
  }

  // add-<entidade> e edit-<entidade>:<id> caem no formulário correspondente.
  const [verbo, entidade] = nome.split('-');
  const abrir = FORMULARIOS[entidade];
  if (abrir && (verbo === 'add' || verbo === 'edit')) abrir(verbo === 'edit' ? arg : null);
}

/* -------------------------------------------------------- backup/restore -- */

function exportar() {
  const conteudo = JSON.stringify(getDados(), null, 2);
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `wealth-office-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function importar(arquivo) {
  try {
    const novos = JSON.parse(await arquivo.text());
    if (!novos || !Array.isArray(novos.ativos) || !Array.isArray(novos.rendas)) {
      alert('Este arquivo não parece um backup do Wealth Office.');
      return;
    }
    substituirDados(novos);
  } catch (e) {
    alert(`Não consegui ler o arquivo: ${e.message}`);
  }
}

/* ------------------------------------------------------------- eventos ---- */

let temporizadorEntrada;

function ligarEventos() {
  document.querySelectorAll('[data-acao]').forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); executarAcao(el.dataset.acao); };
    if (el.getAttribute('role') === 'button') {
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); executarAcao(el.dataset.acao); } };
    }
  });

  // Deslizantes: rótulo atualiza a cada movimento, recálculo total ao soltar —
  // redesenhar a cada pixel arrancaria o próprio controle de sob o cursor.
  document.querySelectorAll('[data-deslizante]').forEach((el) => {
    const chave = el.dataset.deslizante;
    el.oninput = () => {
      ui[chave] = Number(el.value);
      const rotulo = document.querySelector(`[data-valor-de="${chave}"]`);
      if (rotulo && FORMATADORES[chave]) rotulo.textContent = FORMATADORES[chave](Number(el.value));
    };
    el.onchange = () => setUI({ [chave]: Number(el.value) });
  });

  // Campos numéricos: recalcula com folga para não redesenhar a cada tecla.
  document.querySelectorAll('[data-entrada]').forEach((el) => {
    el.oninput = () => {
      const chave = el.dataset.entrada;
      ui[chave] = el.value === '' ? 0 : Number(el.value);
      clearTimeout(temporizadorEntrada);
      temporizadorEntrada = setTimeout(() => {
        setUI({});
        const novo = document.querySelector(`[data-entrada="${chave}"]`);
        if (novo) { novo.focus(); const v = novo.value; novo.value = ''; novo.value = v; }
      }, 350);
    };
  });

  document.querySelectorAll('[data-prompt]').forEach((el) => { el.onclick = () => perguntar(el.dataset.prompt); });

  const entrada = document.getElementById('entradaIA');
  if (entrada) {
    entrada.oninput = () => { ui.entradaIA = entrada.value; };
    entrada.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); perguntar(entrada.value); } };
  }
  const enviar = document.getElementById('enviarIA');
  if (enviar) enviar.onclick = () => perguntar(ui.entradaIA);

  const corpo = document.getElementById('corpoChat');
  if (corpo) corpo.scrollTop = corpo.scrollHeight;

  const arquivo = document.getElementById('arquivoImport');
  if (arquivo) arquivo.onchange = () => { if (arquivo.files?.[0]) importar(arquivo.files[0]); };
}

/* ---------------------------------------------------------------- início -- */

assinar(render);
render();
verificarStatusIA();
