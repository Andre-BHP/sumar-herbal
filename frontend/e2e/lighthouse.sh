#!/usr/bin/env bash
# Lighthouse (móvil, red simulada lenta) con el Edge instalado. Uso: bash e2e/lighthouse.sh http://localhost:4200 ../capturas/lighthouse
BASE="$1"; DEST="$2"; mkdir -p "$DEST"
export CHROME_PATH="${CHROME_PATH:-C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
for r in "" catalogo producto/microdosis-relax nosotros; do
  n=$(echo "${r:-inicio}" | tr / -)
  npx -y lighthouse@12 "$BASE/$r" --quiet --chrome-flags="--headless=new" --output=json --output=html --output-path="$DEST/$n" \
    --only-categories=performance,accessibility,best-practices,seo >/dev/null 2>&1
  node -e "const r=require('$DEST/$n.report.json');console.log('$n', Object.values(r.categories).map(x=>x.id+':'+Math.round(x.score*100)).join(' '), 'LCP', r.audits['largest-contentful-paint'].displayValue, 'CLS', r.audits['cumulative-layout-shift'].displayValue, 'TBT', r.audits['total-blocking-time'].displayValue)"
done
