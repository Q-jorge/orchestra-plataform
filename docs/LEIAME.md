# Manual dos Primeiros passos

`python3 docs/manual.py` gera `manual/Manual-Primeiros-passos-Orchestra.pdf` (uma página por passo do ★ Primeiros passos, no padrão do manual do Gestor de Carteira) e imprime o mapa `MANUAL_PAG`.

- Mudou o conteúdo de um passo no app (`src/6-tutorial.js`, TUT/TUT_COMO)? Mude aqui também.
- Mudou a paginação? Copie o mapa impresso para `MANUAL_PAG` em `src/6-tutorial.js` e publique junto, senão o 📘 abre na página errada.
- O PDF é público (o `.vercelignore` libera só `manual/`): nada de dado de cliente.
