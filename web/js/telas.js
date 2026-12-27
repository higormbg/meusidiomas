// Telas: cada uma devolve o HTML. O treino guarda o andamento em `t`.

import { CONFIG } from './config.js?v=0.7.2';
import { api } from './api.js?v=0.7.2';
import { esc, icon, dataCurta, somaDias, diaSemana } from './ui.js?v=0.7.2';
import { IDIOMAS, VOZ, venceu, cartoesDeHoje, praticaDoDia, sequencia, evolucao, igual, SUPERA_EM, APRENDE_EM, DOMINA_EM, CONVERSAS_PARA_NIVEL, NIVEIS } from './regras.js?v=0.7.2';

// Um idioma só para o app inteiro: escolhido em Hoje ou em qualquer menu, vale em todos e fica guardado no aparelho.
const CHAVE_IDIOMA = 'mi_idioma', COM_IDIOMA = ['erros', 'frases', 'evolucao'];
const guardado = (() => { try { return localStorage.getItem(CHAVE_IDIOMA); } catch { return null; } })();
let escolhido = IDIOMAS.includes(guardado) ? guardado : IDIOMAS[0];
let verdepois = false, versuperados = false;
export const idiomaDe = (tela) => (COM_IDIOMA.includes(tela) ? escolhido : '');
export function escolher(idioma) {
  if (!IDIOMAS.includes(idioma)) return;
  escolhido = idioma;
  try { localStorage.setItem(CHAVE_IDIOMA, idioma); } catch { /* vale só até fechar */ }
}
// Desenhadas aqui porque o Windows não mostra bandeiras em emoji. Inglês usa a dos EUA, a mesma da voz (en-US).
const BANDEIRAS = {
  Inglês: `<path fill="#fff" d="M0 0h21v14H0z"/><path stroke="#c8313e" stroke-width="2" d="M0 1h21M0 5h21M0 9h21M0 13h21"/><path fill="#2f3b7c" d="M0 0h10v8H0z"/><path stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="0 2.6" d="M1.2 1.7h8M2.5 4h6M1.2 6.3h8"/>`,
  Italiano: '<path fill="#fff" d="M0 0h21v14H0z"/><path fill="#12934b" d="M0 0h7v14H0z"/><path fill="#cf2b37" d="M14 0h7v14h-7z"/>',
  Espanhol: '<path fill="#c2182b" d="M0 0h21v14H0z"/><path fill="#ffc61a" d="M0 3.5h21v7H0z"/><path fill="#a3352b" d="M5 5.2h3v2.6a1.5 1.5 0 0 1-3 0z"/>',
};
const bandeira = (idioma) => (BANDEIRAS[idioma] ? `<svg class="bandeira" viewBox="0 0 21 14" aria-hidden="true">${BANDEIRAS[idioma]}</svg>` : '');

export const filtros = () => `<div class="filtros" role="group" aria-label="Idioma">${IDIOMAS.map((i) => `<button class="filtro" data-action="idioma" data-idioma="${i}" aria-pressed="${escolhido === i}">${bandeira(i)}${i}</button>`).join('')}</div>`;
const plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
/** Três balões, um por idioma: a marca do app. */
const balao = (x, y, w, h, cls, txt, cor, lado) => { const r = 24, t = lado < 0 ? `H${x + r + 26}L${x + r - 6} ${y + h + 20}V${y + h}` : `H${x + w - r + 6}V${y + h + 20}L${x + w - r - 26} ${y + h}`;
  const base = lado < 0 ? `${t}H${x + r}` : `${t}H${x + r}`;
  return `<g class="balanca"><path class="${cls}" d="M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}${base}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z"/><text class="${cor}" x="${x + w / 2}" y="${y + h / 2 + 10}">${txt}</text></g>`; };
export const baloes = () => `<svg class="baloes" viewBox="0 0 340 156" aria-hidden="true">${balao(6, 14, 138, 66, 'b-en', 'Hello!', 't-claro', -1)}${balao(204, 4, 130, 66, 'b-es', '¡Hola!', 't-escuro', 1)}${balao(106, 66, 134, 66, 'b-it', 'Ciao!', 't-claro', -1)}</svg>`;
const passos = (n, de) => `<span class="passos" aria-hidden="true">${Array.from({ length: de }, (_, i) => `<i${i < n ? ' class="ok"' : ''}></i>`).join('')}</span>`;
const som = (txt, idioma) => `<button class="som" data-action="falar" data-txt="${esc(txt)}" data-idioma="${esc(idioma)}" aria-label="Ouvir ${esc(txt)}">${icon('som')}</button>`;

// ---------- Voz do aparelho ----------

let vozes = [], fala = null, semSom = null;
export const quandoSemSom = (f) => { semSom = f; };
const temVoz = 'speechSynthesis' in window;
if (temVoz) { const l = () => { vozes = speechSynthesis.getVoices(); }; l(); speechSynthesis.addEventListener?.('voiceschanged', l); }
export function falar(txt, idioma, devagar = false) {
  if (!temVoz) return false;
  // Com o iPhone no silencioso, o Safari cala a página. Tratada como mídia, ela toca como um vídeo.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* segue no modo comum */ }
  // No iPhone, cancelar e falar em seguida engole a fala: só cancela se houver algo tocando.
  const ocupado = speechSynthesis.speaking || speechSynthesis.pending;
  if (ocupado) speechSynthesis.cancel();
  if (speechSynthesis.paused) speechSynthesis.resume();
  const u = new SpeechSynthesisUtterance(txt);
  u.lang = VOZ[idioma] || 'en-US';
  const v = vozes.filter((x) => x.lang.replace('_', '-') === u.lang);
  u.voice = v.find((x) => /premium|enhanced|natural/i.test(x.name)) || v.find((x) => x.default) || v[0] || null;
  u.rate = devagar ? 0.6 : 0.9;
  fala = u; // sem esta referência, o Safari pode descartar a fala antes de tocar
  let tocou = false;
  u.onstart = () => { tocou = true; };
  if (ocupado) setTimeout(() => { if (fala === u) speechSynthesis.speak(u); }, 80); else speechSynthesis.speak(u);
  setTimeout(() => { if (fala === u && !tocou) semSom?.(); }, 2500);
  return true;
}

// ---------- Hoje ----------

export async function telaHoje() {
  const d = await api.dados();
  const { cartoes, sobra } = cartoesDeHoje(d, escolhido);
  const seq = sequencia(d.dias, d.hoje), estudou = d.dias.includes(d.hoje);
  const min = Math.max(1, Math.round(cartoes.length * 0.33));
  // O que falta em cada idioma, com o escolhido na frente. O que já acabou sai da frase.
  const partes = [escolhido, ...IDIOMAS.filter((x) => x !== escolhido)].map((x) => [x, cartoes.filter((c) => c.x.idioma === x).length])
    .filter(([, q]) => q).map(([x, q]) => `${x.toLowerCase()} ${q}`).join(', ').replace(/^./, (c) => c.toUpperCase());
  const misto = new Set(cartoes.map((c) => c.x.idioma)).size > 1 && cartoes[0].x.idioma === escolhido;
  const p = praticaDoDia(d.hoje);
  const semana = Array.from({ length: 7 }, (_, i) => somaDias(d.hoje, i - 6));
  return `<section class="faixa hoje">${baloes()}<div><p class="pergunta-hoje">Qual idioma vamos estudar hoje?</p>${filtros()}</div>${cartoes.length
    ? `<div class="hoje-num"><b>${cartoes.length}</b><span>${cartoes.length === 1 ? 'cartão' : 'cartões'} hoje, uns ${min} min</span></div>
       <p>${esc(partes)}.${misto ? ` Começa pelo ${esc(escolhido.toLowerCase())}.` : ''}${sobra ? ` Mais ${sobra} ficam para os próximos dias.` : ''}</p>
       <button class="btn btn-sol" data-action="treinar">Começar</button>`
    : `<h2>${estudou ? 'Treino de hoje feito' : 'Nada para revisar hoje'}</h2><p>As próximas revisões aparecem aqui no dia certo.</p>`}</section>
    <section class="sec"><div class="sec-cab"><h2>${seq ? `${plural(seq, 'dia seguido', 'dias seguidos')}` : 'Sua semana'}</h2></div>
      <ul class="dias">${semana.map((x) => { const f = d.dias.includes(x); return `<li class="${f ? 'feito' : ''}${x === d.hoje ? ' agora' : ''}"><i>${f ? icon('visto') : ''}</i><span>${x === d.hoje ? 'hoje' : diaSemana(x)}</span></li>`; }).join('')}</ul></section>
    ${p ? `<section class="sec pratica" data-l="${p.idioma}"><div><h2>${bandeira(p.idioma)}${esc(p.titulo)}</h2><p class="muted">Uns 15 minutos no Claude. No fim, os erros e o nível entram aqui.</p></div>
      <p class="fala minha">${esc(p.pedido)}</p><button class="btn" data-action="copiar" data-txt="${esc(p.pedido)}">${icon('copiar')} Copiar pedido</button></section>` : ''}`;
}

// ---------- Treino ----------

let t = null;
export const treinando = () => !!t;
export function iniciarTreino(d) { t = { fila: cartoesDeHoje(d, escolhido).cartoes, i: 0, aberto: false, digitado: '', certos: 0, errados: 0, novas: 0, livres: 0 }; }
const praticados = new Set(); // treino livre desta sessão, só para mostrar que foi feito
/** Treino só dos erros do idioma escolhido, ou de um deles. Fora do dia da revisão é treino livre e não conta. */
export function iniciarErros(d, frase = '') {
  const meus = d.erros.filter((e) => e.idioma === escolhido && !e.superado), noDia = meus.filter((e) => venceu(e, d.hoje));
  const xs = frase ? meus.filter((e) => e.frase === frase) : noDia.length ? noDia : meus;
  if (!xs.length) return;
  t = { fila: xs.map((x) => ({ tipo: 'erro', x, livre: !venceu(x, d.hoje) })), i: 0, aberto: false, digitado: '', certos: 0, errados: 0, novas: 0, livres: 0 };
}
export const encerrarTreino = () => { t = null; fala = null; if (temVoz) speechSynthesis.cancel(); };
const atual = () => t && t.fila[t.i];
export const idiomaTreino = () => { const c = atual(); return c ? c.x.idioma : ''; };
export function topoTreino() {
  const p = Math.round((t.i / t.fila.length) * 100);
  return `<div class="treino-topo"><svg class="andamento" viewBox="0 0 100 12" preserveAspectRatio="none" role="img" aria-label="${p}% do treino"><rect class="f" width="100" height="12"/><rect class="v" width="${p}" height="12"/></svg><span>${Math.min(t.i + 1, t.fila.length)}/${t.fila.length}</span><button data-action="fim-treino" aria-label="Sair do treino">${icon('fechar')}</button></div>`;
}

export function telaTreino() {
  const c = atual();
  if (!c) {
    const partes = [t.novas && plural(t.novas, 'frase nova', 'frases novas'), t.certos && plural(t.certos, 'acerto', 'acertos'), t.errados && plural(t.errados, 'item volta amanhã', 'itens voltam amanhã'), t.livres && plural(t.livres, 'cartão de treino livre', 'cartões de treino livre')].filter(Boolean);
    return `<div class="vazio">${icon('check', 'ico ico-xl')}<h1>Treino feito</h1><p class="muted">${esc(partes.join(', '))}.</p><button class="btn btn-pri" data-action="fim-treino">Voltar</button></div>`;
  }
  const { x, tipo } = c;
  const ouvir = (txt) => `<div class="acoes">${som(txt, x.idioma)}<button class="btn" data-action="falar" data-devagar="1" data-txt="${esc(txt)}" data-idioma="${esc(x.idioma)}">Devagar</button></div>`;
  const frase = `<p class="resposta" lang="${VOZ[x.idioma]}">${esc(x.frase)}</p>${x.soa ? `<p class="muted">${esc(x.soa)}</p>` : ''}${ouvir(x.frase)}`;
  let meio, botoes;
  if (tipo === 'nova') {
    meio = `<span class="selo">${bandeira(x.idioma)}${esc(x.idioma)}, frase nova</span>${frase}<p class="menor">${esc(x.pt)}</p><p class="muted fine">Ouça e repita 3 vezes em voz alta.</p>`;
    botoes = '<button class="btn btn-pri" data-action="nova-ok">Repeti, próxima</button>';
  } else if (tipo === 'frase') {
    meio = `<span class="selo">${bandeira(x.idioma)}Como se diz em ${esc(x.idioma.toLowerCase())}${c.repete ? ', de novo' : ''}?</span>${t.aberto ? `<p class="menor">${esc(x.pt)}</p>${frase}` : `<p class="pergunta">${esc(x.pt)}</p>`}${t.aberto ? '' : '<p class="muted fine">Fale em voz alta antes de ver.</p>'}`;
    botoes = t.aberto ? '<button class="btn" data-action="resposta" data-ok="0">Errei</button><button class="btn btn-pri" data-action="resposta" data-ok="1">Acertei</button>'
      : '<button class="btn btn-pri" data-action="ver">Ver resposta</button>';
  } else if (!t.aberto) {
    meio = `<span class="selo">${bandeira(x.idioma)}Corrija a frase em ${esc(x.idioma.toLowerCase())}${c.livre ? ', treino livre' : ''}</span><p class="pergunta" lang="${VOZ[x.idioma]}">${esc(x.frase)}</p>
      <textarea id="digitado" lang="${VOZ[x.idioma]}" autocapitalize="sentences" autocomplete="on" autocorrect="on" spellcheck="true" aria-label="Escreva a forma certa" placeholder="Escreva a forma certa"></textarea>`;
    botoes = '<button class="btn btn-pri" data-action="ver">Conferir</button>';
  } else {
    const ok = igual(t.digitado, x.certa);
    meio = `<span class="selo ${ok ? 'estado-ok' : 'estado-warn'}">${ok ? 'Certo' : 'Compare com a sua'}</span>${!ok && t.digitado ? `<p class="muted">Você escreveu: ${esc(t.digitado)}</p>` : ''}
      <p class="resposta" lang="${VOZ[x.idioma]}">${esc(x.certa)}</p><p class="muted">${esc(x.porque)}</p>${ouvir(x.certa)}`;
    botoes = ok ? '<button class="btn btn-pri" data-action="resposta" data-ok="1">Próximo</button>'
      : '<button class="btn" data-action="resposta" data-ok="1">Também estava certo</button><button class="btn btn-pri" data-action="resposta" data-ok="0">Errei</button>';
  }
  return `<div class="treino"><div class="cartao">${meio}</div><div class="acoes">${botoes}</div></div>`;
}
export function verResposta() {
  const c = atual(); if (!c) return;
  t.digitado = document.getElementById('digitado')?.value.trim() || '';
  t.aberto = true;
  falar(c.tipo === 'erro' ? c.x.certa : c.x.frase, c.x.idioma);
}
/** Conta só a primeira resposta do dia. O que errou volta no fim do treino até acertar. */
export function responder(acertou) {
  const c = atual(); if (!c) return;
  const tipo = c.tipo === 'erro' ? 'erro' : 'frase';
  if (c.livre && !c.repete) { t.livres += 1; if (acertou) praticados.add(c.x.frase); }
  else if (!c.repete) {
    api.responder({ tipo, idioma: c.x.idioma, item: c.x.frase, acertou });
    if (c.tipo === 'nova') { t.novas += 1; t.fila.push({ tipo: 'frase', x: c.x, repete: true }); } else if (acertou) t.certos += 1; else t.errados += 1;
  }
  if (!acertou) t.fila.push({ ...c, repete: true });
  t.i += 1; t.aberto = false; t.digitado = '';
}
export const falarNova = () => { const c = atual(); if (c && c.tipo === 'nova') falar(c.x.frase, c.x.idioma); };

// ---------- Meus erros ----------

export async function telaErros() {
  const d = await api.dados(), idioma = escolhido;
  const meus = d.erros.filter((e) => e.idioma === idioma).reverse();
  const abertos = meus.filter((e) => !e.superado), ok = meus.filter((e) => e.superado);
  const noDia = abertos.filter((e) => venceu(e, d.hoje));
  const quando = (e) => (venceu(e, d.hoje) ? 'conta hoje' : `conta ${e.proxima === somaDias(d.hoje, 1) ? 'amanhã' : dataCurta(e.proxima)}`);
  const li = (e) => `<li class="erro"><p class="fala riscada" lang="${VOZ[idioma]}">${esc(e.frase)}</p><p class="fala minha" lang="${VOZ[idioma]}"><b>${esc(e.certa)}</b></p>
      <div class="erro-pe"><div>${esc(e.porque)}<br><span class="muted fine">${e.superado ? 'Superado' : `${passos(e.acertos, SUPERA_EM)}${e.acertos} de ${SUPERA_EM} acertos, ${quando(e)}${praticados.has(e.frase) && !venceu(e, d.hoje) ? '. Praticado agora' : ''}`}</span></div>${som(e.certa, idioma)}</div>
      ${e.superado ? '' : `<button class="btn" data-action="corrigir" data-frase="${esc(e.frase)}">${icon('lapis', 'ico ico-sm')} ${venceu(e, d.hoje) ? 'Corrigir' : 'Treinar'}</button>`}</li>`;
  const depois = abertos.filter((e) => !venceu(e, d.hoje));
  const topo = noDia.length ? `<section class="sec"><div class="sec-cab"><h2>Para corrigir hoje</h2><span class="conta">${noDia.length}</span></div>
      <div class="corrigir"><button class="btn btn-pri" data-action="corrigir">${noDia.length === 1 ? 'Corrigir' : 'Corrigir todos'}</button>
      <p class="muted fine">Acertou, sai desta lista e volta em alguns dias. Com ${SUPERA_EM} acertos seguidos, está superado.</p></div><ul>${noDia.map(li).join('')}</ul></section>`
    : abertos.length ? `<div class="lista vazio-ok corrigir"><p><b>Nada para corrigir hoje</b>Os erros voltam no dia da revisão.</p><button class="btn" data-action="corrigir">Treinar mesmo assim</button></div>`
      : `<div class="lista vazio-ok"><b>Nenhum erro em aberto</b>Os erros das suas conversas em ${esc(idioma.toLowerCase())} aparecem aqui.</div>`;
  return `${topo}
    ${depois.length ? `<details class="feitos" data-lista="depois"${verdepois ? ' open' : ''}><summary>${icon('chevron', 'ico ico-sm')} Voltam nos próximos dias (${depois.length})</summary><ul>${depois.map(li).join('')}</ul></details>` : ''}
    ${ok.length ? `<details class="feitos"${versuperados ? ' open' : ''}><summary>${icon('chevron', 'ico ico-sm')} Superados (${ok.length})</summary><ul>${ok.map(li).join('')}</ul></details>` : ''}`;
}

// ---------- Frases ----------

export async function telaFrases() {
  const d = await api.dados(), idioma = escolhido;
  const grupos = new Map();
  d.frases.filter((f) => f.idioma === idioma).forEach((f) => { const g = f.situacao || 'Outras'; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(f); });
  const estado = (f) => (!f.proxima ? '' : `<span class="situacao">${passos(Math.min(f.acertos, DOMINA_EM), DOMINA_EM)}${f.acertos >= DOMINA_EM ? 'dominada' : f.acertos >= APRENDE_EM ? 'aprendida' : 'estudando'}</span>`);
  return `${[...grupos].map(([g, fs]) => `<section class="sec"><div class="sec-cab"><h2>${esc(g)}</h2><span class="conta">${fs.length}</span></div>
    <ul class="lista">${fs.map((f) => `<li class="linha"><div class="linha-txt"><b lang="${VOZ[idioma]}">${esc(f.frase)}</b><span>${esc(f.pt)}</span>${estado(f)}</div>${som(f.frase, idioma)}</li>`).join('')}</ul></section>`).join('')
    || `<div class="lista vazio-ok"><b>Nenhuma frase ainda</b>As frases em ${esc(idioma.toLowerCase())} aparecem aqui.</div>`}`;
}

// ---------- Evolução ----------

function grafico(semanas) {
  const L = 340, base = 92, max = Math.max(4, ...semanas.map((s) => Math.max(s.aprendidas, s.esquecidas * 2)));
  const h = (n) => (n ? Math.max(4, (n / max) * 68) : 0), w = L / semanas.length;
  const cols = semanas.map((s, i) => {
    const x = i * w + w / 2, a = h(s.aprendidas), b = Math.min(34, h(s.esquecidas));
    return `<rect class="mais" x="${x - 11}" y="${base - a}" width="22" height="${a}" rx="6"/>${b ? `<rect class="menos" x="${x - 10}" y="${base + 5}" width="20" height="${b}" rx="5"/>` : ''}
      ${s.aprendidas ? `<text class="val" x="${x}" y="${base - a - 6}">${s.aprendidas}</text>` : ''}${s.esquecidas ? `<text class="val" x="${x}" y="${base + b + 20}">${s.esquecidas}</text>` : ''}
      <text x="${x}" y="162">${esc(i === semanas.length - 1 ? 'hoje' : s.fim.slice(8) + '/' + s.fim.slice(5, 7))}</text>`;
  }).join('');
  const a = semanas.reduce((n, s) => n + s.aprendidas, 0), e = semanas.reduce((n, s) => n + s.esquecidas, 0);
  return `<svg class="semanas" viewBox="0 0 ${L} 168" role="img" aria-label="Oito semanas: ${a} aprendidas e ${e} esquecidas"><line x1="0" x2="${L}" y1="${base + 1}" y2="${base + 1}"/>${cols}</svg>`;
}

const tempo = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`);

export async function telaEvolucao() {
  const d = await api.dados(), idioma = escolhido, e = evolucao(d, idioma), n = e.nivel;
  const falta = CONVERSAS_PARA_NIVEL - n.conversas;
  const situacao = n.geral ? `Nível atual, medido em ${plural(n.conversas, 'conversa', 'conversas')}`
    : n.conversas ? `${n.provisorio ? `Por enquanto, ${n.provisorio}. Para confirmar, ` : 'Medindo: '}${falta > 0 ? `${falta === 1 ? 'falta 1 conversa' : `faltam ${falta} conversas`}` : 'faltam notas em alguma habilidade'}` : 'O nível aparece depois de 5 conversas no Claude';
  const placar = (x) => `<li class="linha"><div class="linha-txt"><b>${esc(x.nome)}</b></div><div class="linha-dir"><b>${plural(x.erradas, 'errada', 'erradas')}</b>${plural(x.certas, 'certa', 'certas')}</div></li>`;
  const num = (v, txt) => `<div class="num"><b>${v}</b><span>${txt}</span></div>`;
  return `<section class="faixa"><div class="nivel-cab">${n.geral ? `<b>${n.geral}</b>` : ''}<p>${esc(situacao)}.</p></div>
      <ul class="escada" aria-hidden="true">${NIVEIS.map((x, i) => `<li class="${x === n.geral ? 'aqui' : !n.geral && x === n.provisorio ? 'talvez' : n.geral && i < NIVEIS.indexOf(n.geral) ? 'foi' : ''}">${x}</li>`).join('')}</ul></section>
    ${n.conversas ? `<section class="sec"><div class="sec-cab"><h2>Por habilidade</h2></div><dl class="hab">${n.habilidades.map((h) => { const v = h.firme || h.ultima; return `<div><dt>${h.nome}</dt>${passos(NIVEIS.indexOf(v) + 1, 6)}<dd>${v || '–'}</dd></div>`; }).join('')}</dl></section>` : ''}
    <div class="grade">${num(e.palavras, e.palavras === 1 ? 'palavra aprendida' : 'palavras aprendidas')}${num(e.palavrasEstudo, e.palavrasEstudo === 1 ? 'palavra em estudo' : 'palavras em estudo')}
      ${num(e.minutos ? tempo(e.minutos) : '–', `em ${plural(n.conversas, 'conversa', 'conversas')}`)}${num(e.dias, e.dias === 1 ? 'dia de estudo em 30' : 'dias de estudo em 30')}
      ${num(e.retencao === null ? '–' : `${e.retencao}%`, e.retencao === null ? 'de acerto em 30 dias' : `de acerto em 30 dias: ${plural(e.certas, 'certa', 'certas')} e ${plural(e.erradas, 'errada', 'erradas')}`)}${num(e.errosSuperados, `${e.errosSuperados === 1 ? 'erro superado' : 'erros superados'}, ${e.errosAbertos} em aberto`)}</div>
    <section class="sec"><div class="sec-cab"><h2>Onde você mais erra</h2><span class="conta">30 dias</span></div>${e.erradas
    ? `<ul class="lista">${e.dificuldades.situacoes.map(placar).join('')}</ul><h3 class="sub">Frases mais erradas</h3><ul class="lista">${e.dificuldades.itens.map(placar).join('')}</ul>`
    : `<div class="lista caixa"><p class="muted">${e.certas ? 'Nenhum erro nas revisões até agora.' : 'Aparece depois das primeiras revisões.'}</p></div>`}</section>
    <section class="sec"><div class="sec-cab"><h2>Por semana</h2></div><div class="lista caixa">${e.semanas.some((s) => s.aprendidas || s.esquecidas)
    ? `${grafico(e.semanas)}<div class="legenda"><span><i></i>Aprendidas</span><span><i class="m"></i>Esquecidas</span></div>` : '<p class="muted">O gráfico começa quando as primeiras frases tiverem 3 acertos seguidos, em uns 11 dias de treino.</p>'}</div></section>
    ${e.conversas.length ? `<section class="sec"><div class="sec-cab"><h2>Conversas</h2><span class="conta">${e.conversas.length}</span></div><ul class="lista">${e.conversas.slice(0, 10).map((c) => `<li class="linha"><div class="linha-txt"><b>${esc(c.tema)}</b><span>${esc(c.melhorar)}</span></div><div class="linha-dir"><b>${esc(c.nota)}</b>${esc(dataCurta(c.data))}</div></li>`).join('')}</ul></section>` : ''}`;
}

// ---------- Mais ----------

export async function telaMais() {
  await api.dados();
  const q = api.conferidoEm(), pend = api.pendentes();
  const quando = q ? new Date(q).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'ainda não';
  return `<section class="sec"><div class="sec-cab"><h2>Como conta</h2></div><div class="lista caixa">
      <p>Cada acerto afasta a próxima revisão: 3, 7, 14, 30 e 60 dias. Um erro traz de volta amanhã.</p>
      <p>Frase aprendida: ${APRENDE_EM} acertos seguidos. Dominada: ${DOMINA_EM}. Erro superado: ${SUPERA_EM}.</p>
      <p>O nível só muda com ${CONVERSAS_PARA_NIVEL} conversas seguidas acima ou abaixo do atual. É uma estimativa, não um certificado.</p></div></section>
    <section class="sec"><div class="sec-cab"><h2>Sobre</h2></div><div class="lista sobre"><b>${esc(CONFIG.APP_NAME)}</b><dl>
      <div><dt>Versão</dt><dd>${esc(CONFIG.VERSION)}${CONFIG.AJUSTE ? `, ajuste ${esc(CONFIG.AJUSTE)}` : ''}</dd></div>${CONFIG.BUILD ? `<div><dt>Publicado</dt><dd>${esc(CONFIG.BUILD)}</dd></div>` : ''}
      <div><dt>Dados conferidos</dt><dd>${esc(quando)}</dd></div>${pend ? `<div><dt>Respostas a enviar</dt><dd>${pend}</dd></div>` : ''}
      <div><dt>Desenvolvido por</dt><dd>Higor Gomes</dd></div></dl></div></section>
    <div class="mais-botoes"><button class="btn" data-action="atualizar">${icon('refresh')} Atualizar dados</button><button class="btn" data-action="sair">${icon('out')} Sair</button></div>`;
}
document.addEventListener('toggle', (ev) => { if (!ev.target.matches?.('details.feitos')) return; if (ev.target.dataset.lista === 'depois') verdepois = ev.target.open; else versuperados = ev.target.open; }, true);
