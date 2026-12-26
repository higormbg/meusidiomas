/** Utilitários: propriedades, datas no fuso de Brasília, planilha de cada pessoa e auditoria. */

var TZ = 'America/Sao_Paulo';
var ABA_AUDITORIA = 'Auditoria';

function str_(v) { return v === null || v === undefined ? '' : String(v); }
function iso_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function hojeIso_() { return iso_(new Date()); }
function agoraIso_() { return new Date().toISOString(); }
function limpo_(v, max) { return str_(v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
/** Começando com = + - @ o Sheets trataria como fórmula: o apóstrofo guarda como texto. */
function seguro_(v) { var s = str_(v); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; }

/** Data de célula (Date, "dd/mm/aaaa" ou "aaaa-mm-dd") para AAAA-MM-DD; vazio se não for data. */
function dataCelula_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? '' : iso_(v);
  var s = str_(v).trim(), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}
/** Data ao meio-dia (evita virar o dia por fuso) para gravar na planilha. */
function dataParaCelula_(isoTxt) {
  var p = String(isoTxt).split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2], 12);
}
function somaDias_(isoTxt, n) {
  var p = String(isoTxt).split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
}

var PROPS_ = null;
function propsScript_() { return PropertiesService.getScriptProperties(); }
function propOpcional_(key) {
  if (!PROPS_) PROPS_ = propsScript_().getProperties();
  return PROPS_[key] || '';
}
function prop_(key) {
  var value = propOpcional_(key) || PADROES_[key];
  if (!value) throw apiError_('MISCONFIGURED', 'Propriedade ausente: ' + key);
  return value;
}

/** Planilha de quem está logado: PLANILHAS = "Nome1=ID1, Nome2=ID2" (nomes iguais aos de DONOS). */
function planilhaDe_(email) {
  var nome = nomeDe_(email), id = '';
  prop_('PLANILHAS').split(/[,;]/).forEach(function (par) {
    var i = par.indexOf('=');
    if (i > 0 && par.slice(0, i).trim() === nome) id = par.slice(i + 1).trim();
  });
  if (!nome || !id) throw apiError_('MISCONFIGURED', 'Falta a planilha desta pessoa em PLANILHAS.');
  return SpreadsheetApp.openById(id);
}

/** Lê uma aba como objetos (cabeçalho na linha 1). Cada objeto traz _linha. */
function linhas_(sh) {
  if (!sh) return [];
  var n = sh.getLastRow();
  if (n < 2) return [];
  var valores = sh.getRange(1, 1, n, sh.getLastColumn()).getValues();
  var cab = valores.shift().map(str_);
  return valores.map(function (r, i) {
    var o = { _linha: i + 2 };
    cab.forEach(function (c, j) { if (c) o[c] = r[j]; });
    return o;
  });
}

function audit_(email, acao, detalhe) {
  try {
    var ss = planilhaDe_(propOpcional_('DONO_EMAIL') || allowedEmails_()[0]);
    var sh = ss.getSheetByName(ABA_AUDITORIA);
    if (!sh) {
      sh = ss.insertSheet(ABA_AUDITORIA);
      sh.appendRow(['Quando', 'E-mail', 'Ação', 'Detalhe']);
    }
    sh.appendRow([agoraIso_(), seguro_(email), seguro_(acao), seguro_(str_(detalhe).slice(0, 500))]);
  } catch (e) {
    console.warn('Auditoria falhou: ' + e);
  }
}
