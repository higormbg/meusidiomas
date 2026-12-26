// Regras do método, sem tela e sem rede: o que cai hoje, níveis e evolução.

import { somaDias, diasEntre } from './ui.js?v=0.7.0';

export const IDIOMAS = ['Inglês', 'Italiano', 'Espanhol'];
export const VOZ = { Inglês: 'en-US', Italiano: 'it-IT', Espanhol: 'es-ES' };
// Dias até a próxima revisão depois de 0, 1, 2... acertos seguidos. Igual a api/Idiomas.gs.
export const INTERVALOS = [1, 3, 7, 14, 30, 60, 120];
export const SUPERA_EM = 4;
export const APRENDE_EM = 3; // acertos seguidos, em dias diferentes, para contar como aprendida
export const DOMINA_EM = 5;
export const MAX_REVISOES = 30; // teto do dia, para caber em uns 10 minutos
export const intervalo = (acertos) => INTERVALOS[Math.min(acertos, INTERVALOS.length - 1)];

// Frases novas por dia da semana (0 = domingo). Italiano todo dia, por causa da viagem.
const NOVAS = { Italiano: [5, 5, 5, 5, 5, 5, 5], Inglês: [0, 3, 3, 3, 3, 0, 0], Espanhol: [0, 0, 0, 0, 0, 0, 5] };
const PRATICA = {
  1: { idioma: 'Inglês', titulo: 'Reunião em inglês', pedido: 'Vamos praticar inglês: simule uma reunião de TI comigo por 15 minutos.' },
  2: { idioma: 'Inglês', titulo: 'Entrevista em inglês', pedido: 'Vamos praticar inglês: me entreviste para uma vaga de gestão de TI por 15 minutos.' },
  3: { idioma: 'Inglês', titulo: 'Apresentação em inglês', pedido: 'Vamos praticar inglês: vou defender um projeto de TI para a diretoria e você faz perguntas.' },
  4: { idioma: 'Inglês', titulo: 'Escrita em inglês', pedido: 'Vamos praticar inglês escrito: me dê uma situação de trabalho, eu escrevo o e-mail e você corrige.' },
  6: { idioma: 'Espanhol', titulo: 'Espanhol de leve', pedido: 'Vamos praticar espanhol: me dê um texto curto e fácil, faça 3 perguntas e mostre o que é diferente do português.' },
};
const semana = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
export const praticaDoDia = (hoje) => PRATICA[semana(hoje)] || null;

/** Já está no dia de revisar? */
export const venceu = (x, hoje) => (x.proxima || '0000') <= hoje;

/** Cartões de hoje: erros e frases no prazo (os mais atrasados primeiro) e depois as frases novas.
 * O idioma escolhido vem na frente; os outros continuam no treino, para nenhuma revisão atrasar. */
export function cartoesDeHoje(d, primeiro = '') {
  const vence = (x) => venceu(x, d.hoje);
  const ordem = (a, b) => (a.proxima || '').localeCompare(b.proxima || '');
  const erros = d.erros.filter((e) => !e.superado && vence(e)).sort(ordem).map((x) => ({ tipo: 'erro', x }));
  const frases = d.frases.filter((f) => f.proxima && vence(f)).sort(ordem).map((x) => ({ tipo: 'frase', x }));
  const revisar = [...erros, ...frases];
  const novas = IDIOMAS.flatMap((idioma) => {
    const ja = d.revisoes.filter((r) => r.data === d.hoje && r.idioma === idioma && r.tipo === 'frase' && r.antes === null).length;
    return d.frases.filter((f) => f.idioma === idioma && !f.proxima).slice(0, Math.max(0, NOVAS[idioma][semana(d.hoje)] - ja)).map((x) => ({ tipo: 'nova', x }));
  });
  const cartoes = [...revisar.slice(0, MAX_REVISOES), ...novas], doPrimeiro = (c) => c.x.idioma === primeiro;
  return { cartoes: [...cartoes.filter(doPrimeiro), ...cartoes.filter((c) => !doPrimeiro(c))], sobra: Math.max(0, revisar.length - MAX_REVISOES) };
}

/** Mesma conta da API, para a tela mudar na hora. */
export function aplicar(d, { tipo, idioma, item, acertou }) {
  const lista = tipo === 'erro' ? 'erros' : 'frases';
  const alvo = d[lista].find((x) => x.idioma === idioma && x.frase === item);
  if (!alvo || (alvo.proxima && alvo.proxima > d.hoje)) return d;
  const nova = tipo === 'frase' && !alvo.proxima;
  const depois = nova || !acertou ? 0 : alvo.acertos + 1;
  const novo = { ...alvo, acertos: depois, proxima: somaDias(d.hoje, nova || !acertou ? 1 : intervalo(depois)) };
  if (tipo === 'erro') novo.superado = depois >= SUPERA_EM;
  return {
    ...d, [lista]: d[lista].map((x) => (x === alvo ? novo : x)),
    revisoes: [...d.revisoes, { data: d.hoje, idioma, tipo, item, acertou: nova || acertou, antes: nova ? null : alvo.acertos, depois }],
    dias: d.dias.includes(d.hoje) ? d.dias : [...d.dias, d.hoje],
  };
}

/** Compara respostas digitadas sem ligar para maiúsculas, pontuação e espaços. */
export const igual = (a, b) => {
  const n = (s) => String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,;:!?¿¡"“”()]/g, ' ').replace(/\s+/g, ' ').trim();
  return n(a) === n(b);
};

/** Dias seguidos de estudo. Hoje sem estudo ainda não quebra a sequência. */
export function sequencia(dias, hoje) {
  const s = new Set(dias);
  let dia = s.has(hoje) ? hoje : somaDias(hoje, -1), n = 0;
  while (s.has(dia)) { n += 1; dia = somaDias(dia, -1); }
  return n;
}

// ---------- Nível ----------

export const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const HABILIDADES = [['fluencia', 'Fluência'], ['gramatica', 'Gramática'], ['vocabulario', 'Vocabulário'], ['interacao', 'Interação']];
export const CONVERSAS_PARA_NIVEL = 5;
const mediana = (xs) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];

/** Nível firme: sai com 5 conversas (mediana) e só muda com 5 seguidas acima, ou 5 abaixo. */
export function nivelFirme(notas) {
  const v = notas.map((n) => NIVEIS.indexOf(n)).filter((n) => n >= 0), N = CONVERSAS_PARA_NIVEL;
  if (v.length < N) return null;
  let atual = mediana(v.slice(0, N)), desde = N;
  for (let i = N; i < v.length; i += 1) {
    const ult = v.slice(Math.max(desde, i - N + 1), i + 1);
    if (ult.length < N) continue;
    if (ult.every((x) => x > atual)) { atual = Math.min(...ult); desde = i + 1; } else if (ult.every((x) => x < atual)) { atual = Math.max(...ult); desde = i + 1; }
  }
  return NIVEIS[atual];
}

export function nivelDe(conversas) {
  const cs = [...conversas].sort((a, b) => a.data.localeCompare(b.data));
  const habilidades = HABILIDADES.map(([k, nome]) => {
    const notas = cs.map((c) => c[k]).filter((n) => NIVEIS.includes(n));
    return { nome, firme: nivelFirme(notas), ultima: notas[notas.length - 1] || null };
  });
  const firmes = habilidades.map((h) => h.firme).filter(Boolean);
  const ultimas = habilidades.map((h) => NIVEIS.indexOf(h.firme || h.ultima)).filter((n) => n >= 0);
  return { habilidades, provisorio: ultimas.length === 4 ? NIVEIS[mediana(ultimas)] : null, geral: firmes.length === 4 ? NIVEIS[mediana(firmes.map((n) => NIVEIS.indexOf(n)))] : null, conversas: cs.length };
}

// ---------- Evolução ----------

/** Palavras diferentes de uma lista de frases, sem pontuação nem números. */
export const palavras = (textos) => new Set(textos.flatMap((x) => String(x).toLowerCase().replace(/’/g, "'").match(/\p{L}+(?:['-]\p{L}+)*/gu) || []));
/** Minutos de uma conversa. Ficam no fim do tema: "Entrevista, 15 min". */
export const minutos = (c) => Number(/(\d+)\s*min\.?\s*$/i.exec(c.tema || '')?.[1]) || 0;

const virou = (r) => r.tipo === 'frase' && r.antes !== null && r.antes < APRENDE_EM && r.depois >= APRENDE_EM;
const esqueceu = (r) => r.tipo === 'frase' && r.antes !== null && r.antes >= APRENDE_EM && !r.acertou;

/** Onde estão os erros: acertos e erros por situação e os itens mais errados. Só entram situações e itens com algum erro. */
function dificuldades(provas, frases, erros) {
  const daFrase = new Map(frases.map((f) => [f.frase, f])), doErro = new Map(erros.map((e) => [e.frase, e]));
  const conta = (chave) => {
    const m = new Map();
    provas.forEach((r) => {
      const k = chave(r), x = m.get(k) || { nome: k, certas: 0, erradas: 0 };
      if (r.acertou) x.certas += 1; else x.erradas += 1;
      m.set(k, x);
    });
    const taxa = (x) => x.erradas / (x.certas + x.erradas);
    return [...m.values()].filter((x) => x.erradas).sort((a, b) => b.erradas - a.erradas || taxa(b) - taxa(a)).slice(0, 5);
  };
  return {
    situacoes: conta((r) => (r.tipo === 'erro' ? 'Correção de erros' : daFrase.get(r.item)?.situacao || 'Outras')),
    // O item de um erro é a frase errada: na tela vale a forma certa.
    itens: conta((r) => (r.tipo === 'erro' ? doErro.get(r.item)?.certa : null) || r.item),
  };
}

export function evolucao(d, idioma) {
  const meu = (xs) => xs.filter((x) => x.idioma === idioma);
  const frases = meu(d.frases), erros = meu(d.erros), revs = meu(d.revisoes);
  const no = (r, de, ate) => { const n = diasEntre(r.data, d.hoje); return n >= de && n < ate; };
  const provas = revs.filter((r) => r.antes !== null && no(r, 0, 30));
  const semanas = Array.from({ length: 8 }, (_, i) => 7 - i).map((s) => {
    const rs = revs.filter((r) => no(r, s * 7, s * 7 + 7));
    return { fim: somaDias(d.hoje, -s * 7), aprendidas: rs.filter(virou).length, esquecidas: rs.filter(esqueceu).length };
  });
  // Aprendida: está numa frase aprendida ou na forma certa de um erro superado.
  const sabe = palavras([...frases.filter((f) => f.acertos >= APRENDE_EM).map((f) => f.frase), ...erros.filter((e) => e.superado).map((e) => e.certa)]);
  const vendo = palavras([...frases.filter((f) => f.proxima).map((f) => f.frase), ...erros.map((e) => e.certa)]);
  const conversas = meu(d.conversas);
  return {
    palavras: sabe.size,
    palavrasEstudo: [...vendo].filter((p) => !sabe.has(p)).length,
    minutos: conversas.reduce((n, c) => n + minutos(c), 0),
    dias: new Set([...revs, ...conversas].filter((x) => x.data && no(x, 0, 30)).map((x) => x.data)).size,
    aprendidas: frases.filter((f) => f.acertos >= APRENDE_EM).length,
    dominadas: frases.filter((f) => f.acertos >= DOMINA_EM).length,
    estudando: frases.filter((f) => f.proxima && f.acertos < APRENDE_EM).length,
    total: frases.length,
    retencao: provas.length ? Math.round((provas.filter((r) => r.acertou).length / provas.length) * 100) : null,
    certas: provas.filter((r) => r.acertou).length,
    erradas: provas.filter((r) => !r.acertou).length,
    dificuldades: dificuldades(provas, frases, erros),
    errosAbertos: erros.filter((e) => !e.superado).length,
    errosSuperados: erros.filter((e) => e.superado).length,
    semanas,
    nivel: nivelDe(meu(d.conversas)),
    conversas: meu(d.conversas).sort((a, b) => b.data.localeCompare(a.data)),
  };
}
