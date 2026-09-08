/* Assessor de IA — conversa com o Claude sobre os SEUS números.
   O modelo não recebe um texto com os dados: recebe ferramentas que consultam
   o motor financeiro. Por isso os números que ele cita são sempre os reais. */

import { getDados, ui } from '../store.js';
import { brl, esc, pct, cor } from '../format.js';
import { fluxo, reserva, saude } from '../../../shared/engine.js';

const NOMES_FERRAMENTAS = {
  obter_panorama: 'panorama financeiro',
  obter_diagnostico: 'diagnóstico',
  avaliar_compra: 'análise de compra',
  projetar_patrimonio: 'projeção patrimonial',
  simular_plano_de_metas: 'simulação de metas',
  calcular_aporte_para_meta: 'cálculo de aporte',
  taxas_de_mercado: 'taxas do Banco Central',
};

export function telaAssessor() {
  const d = getDados();
  const f = fluxo(d);
  const r = reserva(d);
  const s = saude(d);

  const sugestoes = [
    ['Diagnóstico da minha saúde financeira', 'Faça um diagnóstico executivo da minha saúde financeira, apontando o que mais pesa contra mim hoje.'],
    ['Minhas metas são realistas?', 'Simule minhas metas e me diga quais não fecham no prazo e o que eu precisaria mudar para que fechassem.'],
    ['Onde devo alocar meu dinheiro?', 'Considerando minha reserva, meu prazo e meu momento, que alocação por classe de ativo faz sentido para mim agora? Compare com as taxas atuais de mercado.'],
    ['O que acontece quando minha renda mudar?', 'Analise o impacto dos eventos futuros do meu fluxo de caixa e me diga como devo me preparar.'],
  ];

  const semIA = ui.iaDisponivel === false;

  const vazio = ui.mensagens.length === 0 ? `
    <div style="display:flex;flex-direction:column;gap:18px;margin:auto 0">
      <div style="font-size:14px;color:var(--text-2);line-height:1.65;max-width:640px">
        Sou seu assessor patrimonial. Eu consulto seus números diretamente — patrimônio de ${brl(fluxoBruto(d))}, superávit de ${brl(f.superavit)}/mês, reserva em ${pct(r.pct, 0)} da meta, saúde ${s.score}/100 — e respondo com base em simulações, não em achismo.
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:700px">
        ${sugestoes.map(([rotulo, prompt]) => `<button class="pillbtn" data-prompt="${esc(prompt)}"
          style="text-align:left;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:16px 18px;color:var(--text);font-weight:500;font-size:13.5px;line-height:1.4">${esc(rotulo)}</button>`).join('')}
      </div>
    </div>` : '';

  const bolhas = ui.mensagens.map((m) => {
    const doUsuario = m.papel === 'user';
    const ferramentas = m.ferramentas?.length
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
          ${[...new Set(m.ferramentas.map((t) => t.nome))].map((n) => `<span class="mono" style="font-size:10.5px;padding:3px 8px;border-radius:6px;background:var(--bg-2);color:var(--text-3);border:1px solid var(--border)">${esc(NOMES_FERRAMENTAS[n] || n)}</span>`).join('')}
        </div>` : '';
    return `<div style="display:flex;justify-content:${doUsuario ? 'flex-end' : 'flex-start'}">
      <div style="max-width:80%;padding:14px 18px;border-radius:14px;font-size:13.8px;line-height:1.65;white-space:pre-wrap;${
        doUsuario ? 'background:var(--green);color:#fff;border-bottom-right-radius:4px'
        : m.erro ? `background:var(--red-soft);color:var(--text);border:1px solid ${cor('red')};border-bottom-left-radius:4px`
        : 'background:var(--surface-2);color:var(--text);border:1px solid var(--border);border-bottom-left-radius:4px'}">${esc(m.texto)}${ferramentas}</div>
    </div>`;
  }).join('');

  const digitando = ui.carregandoIA ? `
    <div style="display:flex;align-items:center;gap:10px;padding:4px 2px">
      <div style="display:flex;gap:6px">
        <span style="width:8px;height:8px;border-radius:50%;background:var(--text-3);animation:blink 1s infinite"></span>
        <span style="width:8px;height:8px;border-radius:50%;background:var(--text-3);animation:blink 1s infinite .2s"></span>
        <span style="width:8px;height:8px;border-radius:50%;background:var(--text-3);animation:blink 1s infinite .4s"></span>
      </div>
      <span style="font-size:12px;color:var(--text-3)">consultando seus números…</span>
    </div>` : '';

  return `<div style="max-width:1000px">
    ${semIA ? `<div style="margin-bottom:18px;padding:16px 18px;background:var(--yellow-soft);border:1px solid var(--yellow);border-radius:12px;font-size:13.5px;line-height:1.6;color:var(--text)">
      <strong>Assessor desligado.</strong> Crie um arquivo <span class="mono">.env</span> na raiz do projeto com <span class="mono">ANTHROPIC_API_KEY=sua-chave</span> e reinicie o servidor (<span class="mono">npm start</span>). Todo o restante do app funciona normalmente sem isso.
    </div>` : ''}

    <div class="card" style="display:flex;flex-direction:column;height:calc(100vh - 210px);min-height:520px;overflow:hidden">
      <div style="padding:20px 26px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:13px">
        <div class="mono" style="width:38px;height:38px;border-radius:11px;background:linear-gradient(140deg,var(--green),var(--teal));display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600">IA</div>
        <div style="flex:1">
          <div style="font-weight:700;font-size:15px">Meu Assessor Financeiro</div>
          <div style="font-size:12px;color:var(--text-3)">Consulta seus dados em tempo real e simula antes de responder</div>
        </div>
        ${ui.mensagens.length ? `<button class="pillbtn" data-acao="limpar-chat" style="background:transparent;border:1px solid var(--border-2);color:var(--text-2);padding:7px 13px;border-radius:9px;font-size:12px">Limpar</button>` : ''}
      </div>

      <div id="corpoChat" style="flex:1;overflow-y:auto;padding:24px 26px;display:flex;flex-direction:column;gap:16px">${vazio}${bolhas}${digitando}</div>

      <div style="padding:18px 26px;border-top:1px solid var(--border);display:flex;gap:12px;align-items:center">
        <input id="entradaIA" type="text" value="${esc(ui.entradaIA)}" placeholder="Pergunte ao seu assessor…" ${semIA ? 'disabled' : ''}
               style="flex:1;background:var(--bg-2);border:1px solid var(--border-2);border-radius:11px;padding:13px 16px;color:var(--text);font-family:var(--font-ui);font-size:14px;outline:none;opacity:${semIA ? '.5' : '1'}">
        <button id="enviarIA" class="pillbtn" ${semIA ? 'disabled' : ''}
                style="background:var(--green);border:none;color:#fff;font-size:14px;padding:13px 22px;border-radius:11px;opacity:${semIA ? '.5' : '1'}">Enviar</button>
      </div>
    </div>
  </div>`;
}

const fluxoBruto = (d) => (d.ativos || []).reduce((s, a) => s + a.valor, 0);
