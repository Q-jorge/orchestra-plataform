#!/bin/sh
# Publica a Orchestra: remonta o index.html a partir de src/, carimba a versão
# (data e hora de Brasília) e manda para a Vercel. Quem está com a plataforma
# aberta vê "Nova versão disponível · Atualizar".
set -e
cd "$(dirname "$0")"
./montar.sh
V=$(TZ=America/Sao_Paulo date +%Y-%m-%dT%H:%M:%S)
sed -i '' "s/<meta name=\"app-versao\" content=\"[^\"]*\">/<meta name=\"app-versao\" content=\"$V\">/" index.html
npx vercel --prod --yes --scope qualitin
echo "versão $V publicada"
