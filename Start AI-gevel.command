#!/bin/zsh
cd -- "${0:A:h}"
url=http://127.0.0.1:8786
if curl -fsS "$url/api/gevel" 2>/dev/null | grep -q '"enabled": true'; then
  open "$url/product.html?id=487#gevel"
elif curl -sS "$url/" -o /dev/null 2>/dev/null; then
  echo 'Stop eerst de bestaande preview op poort 8786 met Ctrl+C en open dit bestand opnieuw.'
  exit 1
else
  exec python3 preview-server.py --ai
fi
