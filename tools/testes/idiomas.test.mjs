import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregar, planilhaFake, abaFake } from './ambiente.mjs';
import * as R from '../../web/js/regras.js';
import { criarDemo } from '../../web/js/demo.js';

const CF = ['Data', 'Idioma', 'Frase', 'Como soa', 'Português', 'Situação', 'Acertos seguidos', 'Próxima revisão'];
const CE = ['Data', 'Idioma', 'Frase original', 'Forma certa', 'Explicação', 'Status', 'Acertos seguidos', 'Próxima revisão'];
const AUD = '408089292111-hr51798btbhq1uh8p3h8s43smfoe5jnt.apps.googleusercontent.com';
const token = (email) => ({ aud: AUD, iss: 'accounts.google.com', exp: 4e9, email_verified: 'true', email });
function montar(agora = new Date('2027-01-10T12:00:00Z')) {
  const ana = planilhaFake({
    Frases: abaFake([CF, ['10/01/2027', 'Italiano', 'Grazie', '', 'Obrigado', 'X', '', ''], ['', 'Italiano', 'Scusi', '', 'Desculpe', 'X', 2, '10/01/2027']]),
    Erros: abaFake([CE, ['09/01/2027', 'Inglês', 'I am agree', 'I agree', 'x', 'A revisar', 3, '']]),
    Conversas: abaFake([['Data', 'Idioma']]),
  });
  const bia = planilhaFake({ Frases: abaFake([CF]), Erros: abaFake([CE]) });
  const a = carregar({ planilhas: { PA: ana, PB: bia }, agora, tokens: { ta: token('ana@exemplo.com'), tb: token('bia@exemplo.com'), tb2: token('bia@trabalho.com'), tx: token('fora@exemplo.com') },
    props: { DONOS: 'ana@exemplo.com=Ana, bia@exemplo.com=Bia, bia@trabalho.com=Bia', PLANILHAS: 'Ana=PA, Bia=PB', SESSION_SECRET: 's'.repeat(40), SESSION_VERSION: '1', DONO_EMAIL: 'ana@exemplo.com' } });
  return { ...a, ana, bia, entrar: (t) => a.chamar('auth.login', { idToken: t }).result.session };
}

test('sem sessão, conta de fora e sessão adulterada não passam', () => {
  const m = montar();
  assert.equal(m.chamar('idiomas.dados').error, 'UNAUTHENTICATED');
  assert.equal(m.chamar('auth.login', { idToken: 'tx' }).error, 'FORBIDDEN');
  const s = m.entrar('ta');
  assert.equal(m.chamar('idiomas.dados', {}, s.slice(0, -2) + 'xx').error, 'UNAUTHENTICATED');
});

test('cada pessoa vê só a própria planilha, com qualquer um dos seus e-mails', () => {
  const m = montar();
  assert.equal(m.chamar('idiomas.dados', {}, m.entrar('ta')).result.frases.length, 2);
  for (const t of ['tb', 'tb2']) { const r = m.chamar('idiomas.dados', {}, m.entrar(t)).result; assert.equal(r.nome, 'Bia'); assert.equal(r.frases.length, 0); }
  assert.equal(m.chamar('rev.registrar', { tipo: 'frase', idioma: 'Italiano', item: 'Grazie', acertou: true }, m.entrar('tb')).error, 'NOT_FOUND');
});

test('revisão: nova, acerto, erro superado, repetição e registro', () => {
  const m = montar(), s = m.entrar('ta');
  const rev = (tipo, idioma, item, acertou) => m.chamar('rev.registrar', { tipo, idioma, item, acertou }, s).result;
  assert.deepEqual(rev('frase', 'Italiano', 'Grazie', true), { depois: 0, proxima: '2027-01-11' });
  assert.deepEqual(rev('frase', 'Italiano', 'Grazie', true), { semMudanca: true });
  assert.deepEqual(rev('frase', 'Italiano', 'Scusi', true), { depois: 3, proxima: '2027-01-24' });
  assert.deepEqual(rev('erro', 'Inglês', 'I am agree', true), { depois: 4, proxima: '2027-02-09' });
  assert.equal(m.ana.abas.Erros.v[1][5], 'Superado');
  assert.equal(m.ana.abas['Revisões'].v.length, 4);
  const d = m.chamar('idiomas.dados', {}, s).result;
  assert.equal(d.revisoes.filter((r) => r.antes === null).length, 1);
  assert.equal(d.erros[0].superado, true);
});

test('app e API fazem a mesma conta', () => {
  for (const acertou of [true, false]) for (const [tipo, idioma, item] of [['frase', 'Italiano', 'Grazie'], ['frase', 'Italiano', 'Scusi'], ['erro', 'Inglês', 'I am agree']]) {
    const m = montar(), s = m.entrar('ta'), r = { tipo, idioma, item, acertou };
    const tela = R.aplicar(m.chamar('idiomas.dados', {}, s).result, r);
    m.chamar('rev.registrar', r, s);
    assert.deepEqual(m.chamar('idiomas.dados', {}, s).result, tela);
  }
});

test('novas do dia respeitam o limite e a ordem da planilha', () => {
  const frases = Array.from({ length: 9 }, (_, i) => ({ idioma: 'Italiano', frase: `f${i}`, acertos: 0, proxima: '' }));
  let d = { hoje: '2027-01-10', frases, erros: [], revisoes: [], dias: [], conversas: [] };
  assert.deepEqual(R.cartoesDeHoje(d).cartoes.map((c) => c.x.frase), ['f0', 'f1', 'f2', 'f3', 'f4']);
  d = R.aplicar(d, { tipo: 'frase', idioma: 'Italiano', item: 'f0', acertou: true });
  assert.equal(R.cartoesDeHoje(d).cartoes.length, 4);
});

test('nível: precisa de 5 conversas e só muda com 5 seguidas', () => {
  assert.equal(R.nivelFirme(['B1', 'B1', 'B1', 'B1']), null);
  const b1 = ['B1', 'B1', 'B2', 'B1', 'B1'];
  assert.equal(R.nivelFirme(b1), 'B1');
  assert.equal(R.nivelFirme([...b1, 'B2', 'B2', 'B2', 'B2']), 'B1');
  assert.equal(R.nivelFirme([...b1, 'B2', 'B2', 'C1', 'B2', 'B2']), 'B2');
  assert.equal(R.nivelFirme([...b1, 'A2', 'A2', 'A2', 'A2', 'A2']), 'A2');
});

test('evolução, sequência e comparação de resposta', () => {
  const e = R.evolucao(criarDemo(), 'Inglês');
  assert.equal(e.aprendidas, 2); assert.equal(e.errosSuperados, 1);
  assert.equal(e.semanas.reduce((n, s) => n + s.aprendidas, 0), 21); assert.equal(e.semanas.reduce((n, s) => n + s.esquecidas, 0), 2);
  assert.equal(R.sequencia(['2027-01-08', '2027-01-09'], '2027-01-10'), 2);
  assert.equal(R.sequencia(['2027-01-07'], '2027-01-10'), 0);
  assert.ok(R.igual('i agree with you', 'I agree with you.'));
  assert.ok(!R.igual('I am agree', 'I agree'));
});

test('dificuldades: conta certas e erradas, sem contar frase nova', () => {
  const hoje = '2026-12-26', r = (item, acertou, antes = 1, tipo = 'frase', data = hoje) => ({ idioma: 'Italiano', data, tipo, item, acertou, antes, depois: 0 });
  const d = { hoje, conversas: [], frases: [{ idioma: 'Italiano', frase: 'Grazie', situacao: 'Cumprimentar', acertos: 0 }, { idioma: 'Italiano', frase: 'Il conto', situacao: 'Restaurante', acertos: 0 }],
    erros: [{ idioma: 'Italiano', frase: 'errada', certa: 'certa', superado: false }],
    revisoes: [r('Grazie', true, null), r('Grazie', true), r('Il conto', false), r('Il conto', false), r('Il conto', true), r('errada', false, 0, 'erro'), r('Grazie', false, 1, 'frase', '2026-10-01')] };
  const e = R.evolucao(d, 'Italiano');
  assert.deepEqual([e.certas, e.erradas, e.retencao], [2, 3, 40]);
  assert.deepEqual(e.dificuldades.situacoes, [{ nome: 'Restaurante', certas: 1, erradas: 2 }, { nome: 'Correção de erros', certas: 0, erradas: 1 }]);
  assert.deepEqual(e.dificuldades.itens.map((x) => x.nome), ['Il conto', 'certa']);
});

test('o idioma escolhido vem primeiro e nenhum cartão some', () => {
  const d = criarDemo(), base = R.cartoesDeHoje(d).cartoes, it = R.cartoesDeHoje(d, 'Italiano').cartoes, nomes = it.map((c) => c.x.idioma);
  assert.equal(it.length, base.length); assert.equal(new Set(it.map((c) => c.x)).size, base.length);
  assert.equal(nomes[0], 'Italiano'); assert.equal(nomes.lastIndexOf('Italiano'), nomes.filter((n) => n === 'Italiano').length - 1);
});

test('palavras, tempo de conversa e nível provisório', () => {
  assert.deepEqual([...R.palavras(["Il conto, per favore!", "Il conto", "Dov’è 12?"])], ['il', 'conto', 'per', 'favore', "dov'è"]);
  assert.equal(R.minutos({ tema: 'Entrevista, 15 min' }), 15); assert.equal(R.minutos({ tema: 'Reunião de 30 min sobre custos' }), 0);
  const hoje = '2026-12-26', c = (data, tema) => ({ idioma: 'Inglês', data, tema, fluencia: 'A2', gramatica: 'A2', vocabulario: 'B1', interacao: 'A2' });
  const f = (frase, acertos, proxima) => ({ idioma: 'Inglês', frase, acertos, proxima });
  const e = R.evolucao({ hoje, frases: [f('I work here', 3, hoje), f('I live here', 1, hoje), f('Not yet', 0, '')], erros: [{ idioma: 'Inglês', frase: 'x', certa: 'I agree', superado: false }],
    conversas: [c(hoje, 'A, 20 min'), c('2026-12-21', 'B')], revisoes: [] }, 'Inglês');
  assert.deepEqual([e.palavras, e.palavrasEstudo, e.minutos, e.dias], [3, 2, 20, 2]);
  assert.deepEqual([e.nivel.provisorio, e.nivel.geral], ['A2', null]);
});
