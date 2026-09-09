/* Cliente do assessor. A chave da API nunca passa por aqui: o navegador
   fala com o próprio servidor do app, e é ele quem fala com a Anthropic. */

import { getDados, ui, setUI } from './store.js';

export async function verificarStatusIA() {
  try {
    const r = await fetch('/api/status');
    const j = await r.json();
    setUI({ iaDisponivel: !!j.iaDisponivel });
  } catch {
    setUI({ iaDisponivel: false });
  }
}

export async function perguntar(texto) {
  const pergunta = (texto || '').trim();
  if (!pergunta || ui.carregandoIA) return;

  setUI((s) => ({
    mensagens: [...s.mensagens, { papel: 'user', texto: pergunta }],
    entradaIA: '',
    carregandoIA: true,
  }));

  try {
    const resposta = await fetch('/api/assessor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // O histórico vai inteiro para o modelo manter o contexto da conversa.
        mensagens: ui.mensagens.map((m) => ({ role: m.papel, content: m.texto })),
        dados: getDados(),
      }),
    });

    const corpo = await resposta.json();
    if (!resposta.ok) {
      setUI((s) => ({
        mensagens: [...s.mensagens, { papel: 'assistant', texto: `${corpo.erro || 'Falha na consulta'}${corpo.detalhe ? `\n\n${corpo.detalhe}` : ''}`, erro: true }],
        carregandoIA: false,
      }));
      return;
    }

    setUI((s) => ({
      mensagens: [...s.mensagens, {
        papel: 'assistant',
        texto: corpo.texto || '(resposta vazia)',
        ferramentas: corpo.ferramentasUsadas || [],
      }],
      carregandoIA: false,
    }));
  } catch (erro) {
    setUI((s) => ({
      mensagens: [...s.mensagens, { papel: 'assistant', texto: `Não consegui falar com o servidor: ${erro.message}. Confirme que ele está rodando (npm start).`, erro: true }],
      carregandoIA: false,
    }));
  }
}
