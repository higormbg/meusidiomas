# Instalação

1. Em <https://script.google.com>, **Novo projeto** com o nome `meusidiomas`. Cole o conteúdo de <https://higormbg.github.io/meusidiomas/instalar/codigo.txt> em `Código.gs`.
2. Em **Configurações do projeto**, marque "Mostrar o arquivo de manifesto" e troque o `appsscript.json` pelo de <https://higormbg.github.io/meusidiomas/instalar/manifesto.txt>.
3. Em **Propriedades do script**, adicione `DONOS` (`seu-email@gmail.com=Nome1`) e `PLANILHAS` (`Nome1=ID da planilha`).
4. Rode a função **`configurar`** e autorize. O registro mostra quantas frases, erros e conversas foram lidos.
5. **Implantar › Nova implantação › App da Web**, executar como **Eu**, acesso **Qualquer pessoa**. Copie a URL `/exec`.
6. Em `web/js/config.js`: `MODE: 'live'` e `API_URL` com essa URL.

Outra pessoa: acrescente em `DONOS` e em `PLANILHAS`, separando por vírgula. Dois e-mails da mesma pessoa usam o mesmo nome.

Publicação automática da API (opcional): segredos `CLASPRC_JSON` e `APPS_SCRIPT_ID` no GitHub.
