#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is nog niet geinstalleerd. Download de LTS-versie van https://nodejs.org"
  read -p "Druk op Enter om te sluiten"
  exit 1
fi
[ -d node_modules ] || npm install
npm start
