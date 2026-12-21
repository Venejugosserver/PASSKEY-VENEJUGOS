#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo 'Instala Node.js 20 LTS o posterior.' >&2
  exit 1
fi
exec node server.js
