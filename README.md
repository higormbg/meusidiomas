# Meus Idiomas

Estudo de inglês, italiano e espanhol a partir dos próprios erros. App no GitHub Pages, API no Apps Script e uma planilha do Google por pessoa, com login Google.

- **Hoje:** os cartões do dia (erros para corrigir, frases para lembrar e frases novas) e a conversa sugerida.
- **Erros:** o que a pessoa disse, a forma certa e o porquê.
- **Frases:** por situação, com a voz do aparelho.
- **Evolução:** nível A1 a C2 por habilidade, frases aprendidas e esquecidas por semana, acerto em 30 dias.

A conversa e a correção acontecem no Claude, que grava na planilha (`docs/roteiro-claude.md`). O app não usa IA paga.

`web/` é o app, `api/` é o Apps Script, `tools/testes/` são os testes (`node --test tools/testes/*.test.mjs`) e `docs/` a instalação.

O repositório é público e só tem código. E-mails, IDs de planilha e segredos ficam nas propriedades do Apps Script; frases, erros e notas ficam nas planilhas. Um teste impede a publicação se algum desses dados entrar aqui.
