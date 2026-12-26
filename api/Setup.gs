/**
 * Instalação. Preencha em Configurações do projeto › Propriedades do script e rode configurar:
 *   DONOS      quem entra: "seu-email@gmail.com=Nome1" (depois, ", email-dela@gmail.com=Nome2")
 *   PLANILHAS  planilha de cada pessoa: "Nome1=ID" (o trecho da URL entre /d/ e /edit)
 * Uma pessoa pode ter dois e-mails: repita o nome em DONOS.
 * Opcionais: ALERT_EMAIL, SEGURANCA_ALERTAS=0.
 */
function configurar() {
  var p = propsScript_();
  ['DONOS', 'PLANILHAS'].forEach(function (k) { if (!p.getProperty(k)) throw new Error('Falta a propriedade ' + k + '.'); });
  p.setProperty('DONO_EMAIL', Session.getEffectiveUser().getEmail().toLowerCase());
  if (!p.getProperty('SESSION_SECRET')) {
    var bytes = [];
    for (var i = 0; i < 4; i++) bytes = bytes.concat(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now() + Math.random()));
    p.setProperty('SESSION_SECRET', b64url_(bytes));
  }
  if (!p.getProperty('SESSION_VERSION')) p.setProperty('SESSION_VERSION', '1');
  PROPS_ = null;
  allowedEmails_().forEach(function (e) {
    var d = handleDados_({}, e);
    Logger.log(d.nome + ': ' + d.frases.length + ' frases, ' + d.erros.length + ' erros, ' + d.conversas.length + ' conversas.');
  });
  Logger.log('Pronto.');
}
