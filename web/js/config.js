// Configuração pública do app.
// Tudo aqui é visível para qualquer pessoa: NUNCA coloque segredos, e-mails ou IDs de planilha.

export const CONFIG = Object.freeze({
  APP_NAME: 'Meus Idiomas',
  // A cada publicação: suba VERSION aqui e em sw.js.
  VERSION: '0.7.2',
  // O deploy preenche a data e o número do ajuste.
  BUILD: '',
  AJUSTE: '',
  // 'demo' usa dados fictícios (js/demo.js), sem login. 'live' usa a API e exige API_URL.
  MODE: 'live',
  // Mesmo Client ID dos outros apps: a origem (higormbg.github.io) é a mesma.
  GOOGLE_CLIENT_ID: '408089292111-hr51798btbhq1uh8p3h8s43smfoe5jnt.apps.googleusercontent.com',
  // URL /exec do Apps Script deste projeto.
  API_URL: 'https://script.google.com/macros/s/AKfycbyDJuA8ffkFupS0C8kc4K3jXFiCeF-FpEt7PDpwDv3zWQag02bUgobAWNAmM2-rDSPj1g/exec',
});
