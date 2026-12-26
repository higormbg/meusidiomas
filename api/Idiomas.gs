/**
 * Dados do app e registro das revisões.
 * Abas: Frases, Erros e Conversas (o Claude acrescenta linhas) e Revisões (o app acrescenta).
 * Revisão espaçada: cada acerto afasta a próxima; um erro traz o item de volta amanhã.
 */

// Dias até a próxima revisão depois de 0, 1, 2... acertos seguidos. Igual a web/js/regras.js.
var INTERVALOS = [1, 3, 7, 14, 30, 60, 120];
var SUPERA_EM = 4; // acertos seguidos para um erro virar "Superado"
var COLS_REVISOES = ['Data', 'Idioma', 'Tipo', 'Item', 'Resultado', 'Acertos antes', 'Acertos depois'];
var TIPOS = { frase: { aba: 'Frases', chave: 'Frase' }, erro: { aba: 'Erros', chave: 'Frase original' } };
var DIAS_HISTORICO = 120;

function intervalo_(acertos) { return INTERVALOS[Math.min(acertos, INTERVALOS.length - 1)]; }
function acertos_(v) { return Math.max(0, Math.floor(Number(v)) || 0); }

function handleDados_(params, email) {
  var ss = planilhaDe_(email), hoje = hojeIso_(), desde = somaDias_(hoje, -DIAS_HISTORICO);
  var t = function (o, c) { return str_(o[c]).trim(); };
  var dias = {};
  var revisoes = linhas_(ss.getSheetByName('Revisões')).map(function (o) {
    return { data: dataCelula_(o['Data']), idioma: t(o, 'Idioma'), tipo: t(o, 'Tipo'), item: t(o, 'Item'), acertou: t(o, 'Resultado') !== 'Errou',
      antes: t(o, 'Acertos antes') === '' ? null : acertos_(o['Acertos antes']), depois: acertos_(o['Acertos depois']) };
  }).filter(function (r) { if (r.data) dias[r.data] = 1; return r.data >= desde; });
  var conversas = linhas_(ss.getSheetByName('Conversas')).map(function (o) {
    return { data: dataCelula_(o['Data']), idioma: t(o, 'Idioma'), tema: t(o, 'Tema'), fluencia: t(o, 'Fluência'), gramatica: t(o, 'Gramática'),
      vocabulario: t(o, 'Vocabulário'), interacao: t(o, 'Interação'), nota: t(o, 'Nota'), melhorar: t(o, 'O que melhorar') };
  }).filter(function (c) { if (c.data) dias[c.data] = 1; return c.data && c.idioma; });
  return {
    hoje: hoje,
    nome: nomeDe_(email),
    frases: linhas_(ss.getSheetByName('Frases')).map(function (o) {
      return { idioma: t(o, 'Idioma'), frase: t(o, 'Frase'), soa: t(o, 'Como soa'), pt: t(o, 'Português'), situacao: t(o, 'Situação'),
        acertos: acertos_(o['Acertos seguidos']), proxima: dataCelula_(o['Próxima revisão']) };
    }).filter(function (f) { return f.idioma && f.frase; }),
    erros: linhas_(ss.getSheetByName('Erros')).map(function (o) {
      return { data: dataCelula_(o['Data']), idioma: t(o, 'Idioma'), frase: t(o, 'Frase original'), certa: t(o, 'Forma certa'), porque: t(o, 'Explicação'),
        superado: t(o, 'Status') === 'Superado', acertos: acertos_(o['Acertos seguidos']), proxima: dataCelula_(o['Próxima revisão']) };
    }).filter(function (e) { return e.idioma && e.frase && e.certa; }),
    conversas: conversas,
    revisoes: revisoes,
    dias: Object.keys(dias).sort(),
  };
}

/**
 * Registra uma resposta. params: { tipo, idioma, item, acertou }.
 * Repetir o mesmo pedido não conta duas vezes: só vale se o item estiver no dia de revisar (ou for novo).
 */
function handleRegistrar_(params, email) {
  var tipo = Object.prototype.hasOwnProperty.call(TIPOS, params.tipo) ? TIPOS[params.tipo] : null;
  var item = limpo_(params.item, 500), idioma = limpo_(params.idioma, 20);
  if (!tipo || !item || !idioma) throw apiError_('BAD_REQUEST', 'Revisão inválida.');
  var trava = LockService.getScriptLock();
  trava.waitLock(15000);
  try {
    var ss = planilhaDe_(email), sh = ss.getSheetByName(tipo.aba);
    var linha = linhas_(sh).filter(function (o) { return limpo_(o[tipo.chave], 500) === item && str_(o['Idioma']).trim() === idioma; })[0];
    if (!linha) throw apiError_('NOT_FOUND', 'Este item não está mais na planilha.');
    var hoje = hojeIso_(), proxima = dataCelula_(linha['Próxima revisão']);
    if (proxima > hoje) return { semMudanca: true };
    var nova = !proxima && params.tipo === 'frase'; // primeira vez: só apresenta, a prova começa amanhã
    var antes = acertos_(linha['Acertos seguidos']);
    var acertou = params.acertou === true;
    var depois = nova || !acertou ? 0 : antes + 1;
    var quando = somaDias_(hoje, nova ? 1 : acertou ? intervalo_(depois) : 1);
    var cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(str_);
    var gravar = function (c, v) { if (cab.indexOf(c) >= 0) sh.getRange(linha._linha, cab.indexOf(c) + 1).setValue(v); };
    gravar('Acertos seguidos', depois);
    if (params.tipo === 'erro') gravar('Status', depois >= SUPERA_EM ? 'Superado' : 'A revisar');
    gravar('Próxima revisão', dataParaCelula_(quando));
    var log = ss.getSheetByName('Revisões');
    if (!log) { log = ss.insertSheet('Revisões'); log.appendRow(COLS_REVISOES); }
    log.appendRow([dataParaCelula_(hoje), idioma, params.tipo, seguro_(item), nova ? 'Nova' : acertou ? 'Acertou' : 'Errou', nova ? '' : antes, depois]);
    return { depois: depois, proxima: quando };
  } finally {
    trava.releaseLock();
  }
}
