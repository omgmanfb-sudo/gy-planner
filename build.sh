#!/bin/bash
# Builds the Orbit app (index.html + sw.js at the repo root) from the files in src/.
# If src/data/personal.js exists (personal starting data, never committed), it also builds the Claude artifact version in dist-claude/.
set -e
cd "$(dirname "$0")"
V=$(tr -d '[:space:]' < src/VERSION)

# The app's files, in load order. ORDER MATTERS: while the page loads, a file can only use
# things defined in files above it. Add new files here.
FILES="
  core.js
  data/store.js
  data/sync.js
  components/toast.js
  views1.js
  components/icons.js
  components/nav.js
  views2.js
  views3.js
  components/charts.js
  views4.js
  actions_a.js
  data/health.js
  components/layout.js
  components/block-row.js
  components/modal.js
  components/log-session.js
  components/checkin.js
  data/backup.js
  components/quick-add.js
  data/conflicts.js
  ui.js
  features.js
  components/projection-card.js
  components/recap-card.js
  components/patterns-card.js
  data/history.js
  components/exam-card.js
  components/calendar-card.js
  data/push-source.js
  data/push-alerts.js
  components/push-card.js
  features2.js
  data/google-sync.js
  components/google-card.js
  features3.js
  features4.js
  components/push-back.js
  features5.js
  planner.js
  components/replan.js
  components/week-card.js
  academic.js
  components/chapter-panel.js
  term.js
  components/a11y.js
  components/focus-trap.js
  quick.js
  components/storage-warning.js
  ai.js
  actions_b.js
"

# Turn the server code in src/push/ into strings the Settings page can show and copy.
node -e 'const fs=require("fs"),r=f=>fs.readFileSync("src/push/"+f,"utf8");fs.writeFileSync("src/data/push-source.js","// Built by build.sh from src/push/. Do not edit.\nconst PUSH_SQL="+JSON.stringify(r("setup.sql"))+";\nconst PUSH_TS="+JSON.stringify(r("orbit-push.ts"))+";\nconst GOOGLE_SQL="+JSON.stringify(r("google.sql"))+";\nconst GOOGLE_TS="+JSON.stringify(r("orbit-google.ts"))+";\n")'
cp src/push/*.ts src/push/*.sql push/ # keep the published copies identical to the source

# All app files joined inside one { } block, so they share names without making them global.
app_js(){ echo "{"; for f in $FILES; do sed "s/__APP_VERSION__/$V/g" "src/$f"; echo; done; echo "}"; }

HEAD_SA='<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#24203f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Orbit"><meta name="apple-mobile-web-app-status-bar-style" content="default"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">'
sed -e "s|<script type=\"application/json\" id=\"claude-artifacts-manifest\">.*</script>|$HEAD_SA|" src/head.html > /tmp/head_sa.html
{ cat /tmp/head_sa.html; echo "<script>"; cat src/data/supabase-client.js; echo "</script><script>"; cat src/data/starter-data.js; app_js; echo "</script></body></html>"; } > index.html
sed "s/__APP_VERSION__/$V/g" src/sw.js > sw.js
if [ -f src/data/personal.js ]; then mkdir -p dist-claude; { cat src/head.html; echo "<script>"; cat src/data/personal.js; app_js; echo "</script></body></html>"; } > dist-claude/index.html; fi

# Syntax check every built script
for f in index.html $( [ -f dist-claude/index.html ] && echo dist-claude/index.html ); do sed -n '/<script>$/,/<\/script><\/body>/p' $f | sed '1d;$d' | grep -v '^</script><script>$' > /tmp/c.js; node --check /tmp/c.js; done
node --check sw.js
echo "built v$V"
