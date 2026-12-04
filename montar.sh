#!/bin/sh
# remonta o index.html a partir de src/ (9-inicio.js sempre por último)
cd "$(dirname "$0")"
cat src/1-shell.html src/2-dados.js src/3-telas-a-e.js src/4-telas-f-k.js src/5-paa.js src/6-tutorial.js src/7-expertises.js src/8-revista.js src/8b-agenda-vistas.js src/8c-campanhas-paa.js src/8d-etapas-nps.js src/8e-banco-grafico.js src/8f-mensal.js src/8g-rsvp.js src/8h-importacao.js src/8i-painel.js src/8j-dashboards.js src/8l-historico-lead.js src/8m-pendencias.js src/8n-projetos-indicado.js src/8o-estrutura.js src/8p-sugestoes.js src/8q-tutorial-coord.js src/8r-nuvem.js src/8s-padroes.js src/8t-alertas.js src/8u-agenda-pessoal.js src/8v-indbi.js src/8v-mensagens.js src/8w-versao.js src/9-inicio.js > index.html
sed -n '/<script>/,/<\/script>/p' index.html | sed '1d;$d' > "${TMPDIR:-/tmp}/orq-check.js" && node --check "${TMPDIR:-/tmp}/orq-check.js" && echo "index.html montado e sem erro de sintaxe"
