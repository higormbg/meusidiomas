// Casco do app: login, roteador e eventos. As telas ficam em telas.js.

import { CONFIG } from './config.js?v=0.7.0';
import { api } from './api.js?v=0.7.0';
import { esc, icon, toast, dataLonga, hojeIso } from './ui.js?v=0.7.0';
import { telaHoje, telaErros, telaFrases, telaEvolucao, telaMais, telaTreino, iniciarTreino, iniciarErros, quandoSemSom, encerrarTreino, treinando, verResposta, responder, falarNova, falar, escolher, filtros, idiomaDe, idiomaTreino, topoTreino, baloes } from './telas.js?v=0.7.0';

const $view = document.getElementById('view');
const $top = document.getElementById('topbar');
const $tabs = document.getElementById('tabbar');

const ABAS = [
  { rota: 'hoje', txt: 'Hoje', ico: 'home', tela: telaHoje, titulo: 'Hoje' },
  { rota: 'erros', txt: 'Erros', ico: 'lapis', tela: telaErros, titulo: 'Meus erros' },
  { rota: 'frases', txt: 'Frases', ico: 'livro', tela: telaFrases, titulo: 'Frases' },
  { rota: 'evolucao', txt: 'Evolução', ico: 'subir', tela: telaEvolucao, titulo: 'Evolução' },
  { rota: 'mais', txt: 'Mais', ico: 'more', tela: telaMais, titulo: 'Mais' },
];
const rota = () => { const r = location.hash.replace(/^#\/?/, '').split('/')[0]; return ABAS.find((a) => a.rota === r) || ABAS[0]; };

function barras(aba) {
  const data = aba.rota === 'hoje' ? `<p class="data-hoje">${esc(dataLonga(hojeIso()).replace(/^./, (c) => c.toUpperCase()))}${api.mode === 'demo' ? ' <span class="demo-tag">demonstração</span>' : ''}</p>` : '';
  $top.innerHTML = treinando() ? topoTreino() : `${data}<h1 class="titulo">${esc(aba.titulo)}</h1>${idiomaDe(aba.rota) ? filtros() : ''}`;
  if (!$tabs.firstElementChild) $tabs.innerHTML = `<div class="abas"><i class="guia" aria-hidden="true"></i>${ABAS.map((a) => `<a href="#/${a.rota}" class="aba" data-rota="${a.rota}">${icon(a.ico)}<span>${a.txt}</span></a>`).join('')}</div>`;
  $tabs.firstElementChild.style.setProperty('--n', ABAS.length);
  $tabs.querySelector('.guia').style.setProperty('--i', ABAS.indexOf(aba));
  $tabs.querySelectorAll('.aba').forEach((a) => {
    const on = a.dataset.rota === aba.rota;
    a.classList.toggle('is-on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

let renderId = 0;
async function render() {
  document.body.classList.toggle('treinando', treinando());
  if (!api.isAuthenticated()) { encerrarTreino(); telaLogin(); return; }
  document.body.classList.remove('is-login');
  const aba = rota(), meu = ++renderId;
  document.body.dataset.l = treinando() ? idiomaTreino() : idiomaDe(aba.rota); // a cor da tela
  barras(aba);
  if (treinando()) { $view.dataset.rota = 'treino'; $view.innerHTML = telaTreino(); return; }
  if ($view.dataset.rota !== aba.rota) $view.innerHTML = '<div class="carregando" role="status"><span class="spinner"></span></div>';
  try {
    const html = await aba.tela();
    if (meu !== renderId) return;
    $view.dataset.rota = aba.rota;
    $view.innerHTML = html;
  } catch (e) {
    if (meu !== renderId) return;
    if (!api.isAuthenticated()) { telaLogin(); return; }
    $view.dataset.rota = '';
    $view.innerHTML = `<div class="vazio">${icon('alert', 'ico ico-xl')}<h1>Não deu para carregar</h1><p class="muted">${esc(e.message || 'Erro')}</p><button class="btn" data-action="atualizar">${icon('refresh')} Tentar de novo</button></div>`;
  }
}

function telaLogin() {
  document.body.classList.add('is-login'); document.body.dataset.l = '';
  $top.innerHTML = ''; $tabs.innerHTML = '';
  $view.dataset.rota = 'login';
  $view.innerHTML = `<div class="login">${baloes()}<h1>${esc(CONFIG.APP_NAME)}</h1>
    <p>Palavras, erros e evolução em inglês, italiano e espanhol.</p>
    ${api.mode === 'demo' ? '<button class="btn btn-sol" data-action="entrar-demo">Ver a demonstração</button><p class="fine">Com dados fictícios.</p>'
    : `<div id="gsi"></div><p class="fine">${icon('lock', 'ico ico-sm')} Acesso restrito a usuários autorizados.</p>`}</div>`;
  if (api.mode === 'live') iniciarGoogle();
}

function erroLogin(e) {
  if (e.code === 'FORBIDDEN') return 'Este e-mail não tem acesso.';
  if (e.code === 'MISCONFIGURED') return 'Falta rodar a função configurar no Apps Script.';
  if (e.code === 'RATE_LIMITED') return 'Muitas tentativas. Espere um minuto.';
  return `Não foi possível entrar. ${e.message || ''} (${e.code || 'erro'})`;
}

function iniciarGoogle() {
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true;
  s.onload = () => {
    window.google.accounts.id.initialize({
      client_id: CONFIG.GOOGLE_CLIENT_ID, ux_mode: 'popup',
      callback: async ({ credential }) => {
        $view.innerHTML = '<div class="carregando" role="status"><span class="spinner"></span>Entrando…</div>';
        try { await api.loginWithGoogle(credential); render(); } catch (e) { telaLogin(); toast(erroLogin(e)); }
      },
    });
    window.google.accounts.id.renderButton(document.getElementById('gsi'), { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'pt-BR' });
  };
  s.onerror = () => {
    const caixa = document.getElementById('gsi');
    if (caixa) caixa.innerHTML = '<p class="muted">Não deu para carregar o login do Google. Confira a conexão e abra de novo.</p>';
  };
  document.head.appendChild(s);
}

// ---------- Eventos ----------

const passo = () => { render(); window.scrollTo(0, 0); };
const ACOES = {
  'entrar-demo': () => { api.loginDemo(); render(); },
  idioma: (el) => { escolher(el.dataset.idioma); render(); },
  falar: (el) => { if (!falar(el.dataset.txt, el.dataset.idioma, !!el.dataset.devagar)) toast('Este navegador não tem voz.'); },
  treinar: async () => { iniciarTreino(await api.dados()); falarNova(); passo(); },
  corrigir: async (el) => { iniciarErros(await api.dados(), el.dataset.frase || ''); passo(); },
  ver: () => { verResposta(); passo(); },
  'nova-ok': () => { responder(true); falarNova(); passo(); },
  resposta: (el) => { responder(el.dataset.ok === '1'); falarNova(); passo(); },
  'fim-treino': () => { encerrarTreino(); passo(); },
  copiar: async (el) => { try { await navigator.clipboard.writeText(el.dataset.txt); toast('Copiado. Cole numa conversa do Claude.'); } catch { toast('Não deu para copiar. Selecione o texto.'); } },
  atualizar: async (el) => { el.disabled = true; try { await api.dados({ forcar: true }); toast('Dados atualizados.'); } catch (e) { toast(e.message); } render(); },
  sair: async () => { try { await api.logout(); location.hash = '#/hoje'; render(); } catch (e) { toast(e.message); } },
};
quandoSemSom(() => toast('Sem som? Tire o iPhone do silencioso e aumente o volume.'));
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (el && ACOES[el.dataset.action]) ACOES[el.dataset.action](el);
});
window.addEventListener('hashchange', () => { encerrarTreino(); render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && api.mode === 'live' && api.isAuthenticated()) api.atualizar(); });
// Dados novos não interrompem um treino no meio.
api.onChange((t) => { if (t === 'auth' || !treinando()) render(); });

if (api.mode === 'live' && 'serviceWorker' in navigator && location.protocol === 'https:') {
  const jaTinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (jaTinha && !treinando()) location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(() => { /* segue sem offline */ });
}

render();
