#!/bin/bash
# Publica os dois sites no Firebase Hosting (rodar no Cloud Shell do projeto nutricao-johnny).
set -e
P=nutricao-johnny
cd ~ && rm -rf mpmt && git clone -q --depth 1 -b nova-versao https://github.com/Diiionas/meuprato-meutreino.git mpmt
cd mpmt/hospedagem
for s in meuprato-app meutreino-br; do
  firebase hosting:sites:get "$s" --project $P >/dev/null 2>&1 || firebase hosting:sites:create "$s" --project $P --non-interactive
done
firebase target:apply hosting prato meuprato-app --project $P
firebase target:apply hosting treino meutreino-br --project $P
firebase deploy --only hosting --project $P --non-interactive
echo "PRONTO: https://meuprato-app.web.app e https://meutreino-br.web.app"
