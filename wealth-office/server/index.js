/* ============================================================================
   SERVIDOR — serve o app e expõe o assessor de IA.
   A chave da API vive AQUI, no servidor. Ela nunca vai para o navegador:
   se fosse embutida no front-end, qualquer usuário poderia extraí-la.
   ========================================================================== */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

import { conversar, MODELO_PADRAO } from './assessor.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = Number(process.env.PORT || 5173);
const MODELO = process.env.ANTHROPIC_MODEL || MODELO_PADRAO;

/* ------------------------------------------------------------ .env ------- */

async function carregarEnv() {
  try {
    const texto = await fs.readFile(path.join(RAIZ, '.env'), 'utf8');
    for (const linha of texto.split('\n')) {
      const m = linha.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* sem .env — usa as variáveis de ambiente do sistema */ }
}

/* ------------------------------------------------------ arquivos estáticos - */

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};

// Só estes prefixos são publicados. node_modules, .env e o servidor nunca saem daqui.
const PUBLICOS = ['app/', 'shared/'];

async function servirArquivo(url, res) {
  let rel = url === '/' ? 'app/index.html' : decodeURIComponent(url).replace(/^\/+/, '').split('?')[0];
  const destino = path.resolve(RAIZ, rel);

  if (!destino.startsWith(RAIZ + path.sep) || !PUBLICOS.some((p) => path.relative(RAIZ, destino).replace(/\\/g, '/').startsWith(p))) {
    res.writeHead(403).end('Acesso negado');
    return;
  }
  try {
    const conteudo = await fs.readFile(destino);
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(destino)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(conteudo);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
  }
}

const lerCorpo = (req) => new Promise((ok, falha) => {
  let bruto = '';
  req.on('data', (p) => {
    bruto += p;
    if (bruto.length > 2_000_000) { falha(new Error('Corpo grande demais')); req.destroy(); }
  });
  req.on('end', () => { try { ok(JSON.parse(bruto || '{}')); } catch (e) { falha(e); } });
  req.on('error', falha);
});

const json = (res, status, corpo) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(corpo));
};

/* ------------------------------------------------------------ servidor ---- */

await carregarEnv();
const temChave = Boolean(process.env.ANTHROPIC_API_KEY);
const cliente = temChave ? new Anthropic() : null;

const servidor = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/api/status') {
    return json(res, 200, { ok: true, iaDisponivel: temChave, modelo: temChave ? MODELO : null });
  }

  if (req.method === 'POST' && req.url === '/api/assessor') {
    if (!temChave) {
      return json(res, 503, {
        erro: 'IA não configurada',
        detalhe: 'Defina ANTHROPIC_API_KEY no arquivo .env (veja .env.example) e reinicie o servidor.',
      });
    }
    try {
      const { mensagens, dados } = await lerCorpo(req);
      if (!Array.isArray(mensagens) || !mensagens.length) return json(res, 400, { erro: 'mensagens é obrigatório' });
      if (!dados || !Array.isArray(dados.ativos)) return json(res, 400, { erro: 'dados financeiros ausentes ou inválidos' });
      const resultado = await conversar(cliente, mensagens, dados, MODELO);
      return json(res, 200, resultado);
    } catch (erro) {
      console.error('[assessor]', erro);
      const status = erro?.status === 429 ? 429 : erro?.status === 401 ? 401 : 500;
      return json(res, status, {
        erro: status === 401 ? 'Chave da API inválida'
          : status === 429 ? 'Limite de uso da API atingido — tente em instantes'
          : 'Falha ao consultar o assessor',
        detalhe: erro?.message,
      });
    }
  }

  if (req.method === 'GET') return servirArquivo(req.url, res);
  res.writeHead(405).end('Método não permitido');
});

servidor.listen(PORTA, () => {
  console.log(`\n  Wealth Office  →  http://localhost:${PORTA}`);
  console.log(temChave
    ? `  Assessor de IA ativo · modelo ${MODELO}\n`
    : `  Assessor de IA DESLIGADO · defina ANTHROPIC_API_KEY no .env para ligá-lo\n`);
});
