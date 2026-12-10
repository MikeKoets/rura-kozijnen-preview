#!/bin/zsh
cd -- "${0:A:h}"
url='http://127.0.0.1:8786/product.html?id=487'
if ! curl -fsS 'http://127.0.0.1:8786/maatwerk-data.js' -o /dev/null; then
  (sleep 1; open "$url") &
  exec python3 preview-server.py
fi
open "$url"
