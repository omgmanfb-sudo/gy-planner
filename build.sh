#!/bin/bash
# Builds the standalone Orbit app (index.html + sw.js at the repo root) from src/.
# Optional: if src/data.js exists (personal seed, never committed), also builds the Claude artifact version to dist-claude/.
set -e
cd "$(dirname "$0")"
V=$(tr -d '[:space:]' < src/VERSION)
S=src
node -e 'const fs=require("fs"),r=f=>fs.readFileSync("src/push/"+f,"utf8");fs.writeFileSync("src/push_src.js","const PUSH_SQL="+JSON.stringify(r("setup.sql"))+";\nconst PUSH_TS="+JSON.stringify(r("orbit-push.ts"))+";\nconst GOOGLE_SQL="+JSON.stringify(r("google.sql"))+";\nconst GOOGLE_TS="+JSON.stringify(r("orbit-google.ts"))+";\n")'
cp src/push/*.ts src/push/*.sql push/ # keep the published copies identical to the source
JS="core.js views1.js views2.js views3.js views4.js actions_a.js storage.js ui.js features.js push_src.js features2.js features3.js features4.js features5.js planner.js academic.js term.js quick.js ai.js actions_b.js"
cat_js(){ for f in $JS; do [ -f "$S/$f" ] && sed "s/__APP_VERSION__/$V/g" "$S/$f"; done; }
HEAD_SA='<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#24203f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Orbit"><meta name="apple-mobile-web-app-status-bar-style" content="default"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">'
sed -e "s|<script type=\"application/json\" id=\"claude-artifacts-manifest\">.*</script>|$HEAD_SA|" $S/head.html > /tmp/head_sa.html
{ cat /tmp/head_sa.html; echo "<script>"; cat $S/sync.js; echo "</script><script>"; cat $S/data_public.js; cat_js; echo "</script></body></html>"; } > index.html
sed "s/__APP_VERSION__/$V/g" $S/sw.js > sw.js
if [ -f $S/data.js ]; then mkdir -p dist-claude; { cat $S/head.html; echo "<script>"; cat $S/data.js; cat_js; echo "</script></body></html>"; } > dist-claude/index.html; fi
# Syntax check every built script
for f in index.html $( [ -f dist-claude/index.html ] && echo dist-claude/index.html ); do sed -n '/<script>$/,/<\/script><\/body>/p' $f | sed '1d;$d' | grep -v '^</script><script>$' > /tmp/c.js; node --check /tmp/c.js; done
node --check sw.js
echo "built v$V"
