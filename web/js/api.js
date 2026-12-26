// Camada de dados. 'demo': dados fictícios em memória. 'live': API do Apps Script.
// Cada resposta do treino vale na hora e fica numa fila no aparelho até a planilha confirmar:
// dá para treinar sem internet e nada se perde ao fechar o app.

import { CONFIG } from './config.js?v=0.4.1';
import { aplicar } from './regras.js?v=0.4.1';

const SESSION_KEY = 'mi_session', CACHE_KEY = 'mi_cache', CONF_KEY = 'mi_conferido', FILA_KEY = 'mi_fila';
const DEMO = CONFIG.MODE === 'demo';
let demoLogado = false, dados = null, enviando = null, lendo = null;
const ouvintes = new Set();
const emitir = (t) => ouvintes.forEach((f) => { try { f(t); } catch { /* a tela trata */ } });
const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem storage */ } };
const json = (k, padrao) => { try { return JSON.parse(ler(k)) ?? padrao; } catch { return padrao; } };
let fila = DEMO ? [] : json(FILA_KEY, []);
const guardarFila = () => gravar(FILA_KEY, fila.length ? JSON.stringify(fila) : null);

function sessaoValida() {
  const tok = ler(SESSION_KEY);
  if (!tok) return false;
  try { return Number(JSON.parse(atob(tok.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).exp) * 1000 > Date.now(); } catch { return false; }
}
// Sessão vencida: sai o login e a cópia, mas as respostas ainda não enviadas ficam para a próxima entrada.
function limparSessao() { [SESSION_KEY, CACHE_KEY, CONF_KEY].forEach((k) => gravar(k, null)); dados = null; }
function erro(code, message) { const e = new Error(message); e.code = code; return e; }

async function request(action, params = {}) {
  if (!CONFIG.API_URL) throw erro('MISCONFIGURED', 'API_URL não configurada.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  let data;
  try {
    // text/plain evita o preflight de CORS, que o Apps Script não trata.
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ctrl.signal,
      body: JSON.stringify({ action, params, session: ler(SESSION_KEY) }),
    });
    const txt = await res.text();
    try { data = JSON.parse(txt); } catch { throw erro('BAD_RESPONSE', 'Resposta inesperada do servidor. Tente de novo em instantes.'); }
  } catch (e) {
    if (e.code && typeof e.code === 'string') throw e;
    throw e.name === 'AbortError' ? erro('TIMEOUT', 'O servidor não respondeu a tempo.') : erro('OFFLINE', 'Sem conexão com o servidor.');
  } finally { clearTimeout(timer); }
  if (data.ok && typeof data.session === 'string' && data.session.length < 2048) gravar(SESSION_KEY, data.session);
  if (!data.ok) {
    if (data.error === 'UNAUTHENTICATED' || data.error === 'FORBIDDEN') { limparSessao(); emitir('auth'); }
    throw erro(data.error, data.message || 'Erro na API');
  }
  return data.result;
}

/** Envia a fila, uma resposta por vez e na ordem. Para na primeira falha e tenta de novo depois. */
function enviar() {
  if (DEMO || enviando || !fila.length || !sessaoValida()) return enviando || Promise.resolve();
  enviando = (async () => {
    while (fila.length) {
      try { await request('rev.registrar', fila[0]); } catch (e) {
        if (!['NOT_FOUND', 'BAD_REQUEST'].includes(e.code)) break; // item apagado da planilha: segue sem ele
      }
      fila.shift(); guardarFila();
    }
  })().finally(() => { enviando = null; emitir('fila'); });
  return enviando;
}

function lerPlanilha() {
  if (lendo) return lendo;
  lendo = (async () => {
    await enviar();
    const d = await request('idiomas.dados');
    if (!sessaoValida()) return;
    gravar(CACHE_KEY, JSON.stringify(d));
    gravar(CONF_KEY, new Date().toISOString());
    dados = fila.reduce(aplicar, d); // o que ainda não subiu continua valendo na tela
  })().finally(() => { lendo = null; });
  return lendo;
}

export const api = {
  mode: CONFIG.MODE,
  onChange(fn) { ouvintes.add(fn); },
  isAuthenticated() { return DEMO ? demoLogado : sessaoValida(); },
  loginDemo() { demoLogado = true; },
  async loginWithGoogle(idToken) {
    const r = await request('auth.login', { idToken, aparelho: /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'navegador' });
    if (fila.length && ler('mi_dono') !== r.user) { fila = []; guardarFila(); } // fila de outra pessoa não vale
    gravar('mi_dono', r.user);
    gravar(SESSION_KEY, r.session);
  },
  async logout() {
    if (DEMO) { demoLogado = false; return; }
    await enviar();
    if (fila.length) throw erro('PENDENTE', 'Há respostas ainda não salvas. Conecte à internet antes de sair.');
    try { await request('auth.logout'); } catch { /* sai do mesmo jeito */ }
    limparSessao();
  },
  async dados({ forcar = false } = {}) {
    if (DEMO) { if (!dados) dados = (await import('./demo.js?v=0.4.1')).criarDemo(); return dados; }
    if (!forcar && dados) return dados;
    const c = !forcar && json(CACHE_KEY, null);
    if (c) { dados = fila.reduce(aplicar, c); this.atualizar(); return dados; }
    await lerPlanilha();
    return dados;
  },
  atualizar() {
    if (DEMO) return;
    const antes = JSON.stringify(dados);
    lerPlanilha().then(() => { if (JSON.stringify(dados) !== antes) emitir('data'); }).catch(() => {});
  },
  responder(r) {
    dados = aplicar(dados, r);
    if (DEMO) return;
    fila.push(r); guardarFila(); enviar();
  },
  pendentes: () => fila.length,
  conferidoEm: () => (DEMO ? new Date().toISOString() : ler(CONF_KEY) || ''),
};
