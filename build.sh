#!/bin/bash
# Builds the Orbit app (index.html + sw.js at the repo root) from the files in src/.
# If src/data/personal.js exists (personal starting data, never committed), it also builds the Claude artifact version in dist-claude/.
set -e
cd "$(dirname "$0")"
V=$(tr -d '[:space:]' < src/VERSION)

# The app's files, in load order. ORDER MATTERS: while the page loads, a file can only use
# things defined in files above it. Add new files here.
FILES="
  logic/helpers.js
  app/standalone.js
  data/store.js
  data/text-size.js
  data/timer-sound.js
  data/reward-choices.js
  data/device-id.js
  data/shared-clock.js
  data/sync.js
  data/push-source.js
  data/widget-source.js
  logic/study.js
  logic/day-plan.js
  logic/focus-clock.js
  logic/timer-length.js
  logic/timer-sitting.js
  logic/split-sitting.js
  logic/places/solar.js
  logic/places/stars.js
  logic/places/worlds.js
  logic/places/deep.js
  logic/places/sets.js
  logic/places/distances.js
  logic/trip.js
  logic/flight.js
  logic/alerts.js
  logic/palettes.js
  logic/theme.js
  logic/projection.js
  logic/recap.js
  logic/patterns.js
  logic/grades.js
  logic/exams.js
  logic/planner.js
  logic/evidence.js
  logic/term.js
  logic/homework.js
  logic/streaks.js
  logic/praise-lines.js
  logic/praise.js
  logic/wins.js
  logic/figures.js
  logic/sky-map.js
  logic/ai.js
  app/core.js
  data/health.js
  data/backup.js
  data/merge.js
  data/conflicts.js
  data/history.js
  data/renumber.js
  data/push-alerts.js
  data/google-sync.js
  app/events.js
  components/toast.js
  components/icons.js
  components/nav.js
  components/sidebar.js
  components/edge-bar.js
  components/layout.js
  components/looks/kinds.js
  components/looks/near.js
  components/looks/distant.js
  components/space-sky-shader.js
  components/looks/space-globe-shader.js
  components/looks/space-deep-shader.js
  components/looks/space-star-shader.js
  components/looks/space-gas-shader.js
  components/space-canvas.js
  components/space-view.js
  components/place-pics.js
  components/place-parts.js
  components/space-sound-recipe.js
  components/space-sound.js
  components/reward-shaders.js
  components/reward-sound.js
  components/reward-big.js
  components/reward-over.js
  components/reward-sight-shaders.js
  components/reward-sight-shaders2.js
  components/reward-sights.js
  components/reward-pill.js
  components/day-dial.js
  components/night-card.js
  components/block-row.js
  components/charts.js
  components/modal.js
  components/subject-form.js
  components/log-session.js
  components/split-log.js
  components/checkin.js
  components/quick-add.js
  components/projection-card.js
  components/recap-card.js
  components/patterns-card.js
  components/exam-card.js
  components/calendar-card.js
  components/alert-times.js
  components/push-card.js
  components/google-card.js
  components/widget-card.js
  components/push-back.js
  components/replan.js
  components/week-card.js
  components/chapter-panel.js
  components/a11y.js
  components/storage-warning.js
  components/rewards-card.js
  pages/today.js
  components/focus-trap.js
  components/sheet-drag.js
  pages/schedule.js
  pages/study/index.js
  pages/study/chapters.js
  pages/study/left.js
  pages/study/time.js
  pages/study/papers.js
  pages/study/errors.js
  components/timer-corner.js
  components/seg-bar.js
  components/timer-buttons.js
  components/timer-end.js
  pages/focus.js
  pages/places.js
  pages/review.js
  pages/sky/shader.js
  pages/sky/picture.js
  pages/sky/index.js
  pages/todo.js
  pages/gp.js
  pages/sleep.js
  pages/habits.js
  pages/driving.js
  pages/settings.js
  pages/more.js
  pages/appearance.js
  pages/school/index.js
  pages/school/week.js
  pages/school/timetable.js
  pages/school/dates.js
  pages/school/homework.js
  pages/today-glance.js
  pages/ai.js
  components/rewards.js
  app/start.js
"

# The look: these files are joined into one <style> in the page's head, in this order (later files can adjust earlier ones).
STYLES="tokens base controls nav content sheet day space reward sky places pages"
HEAD=$(mktemp)
node -e 'const fs=require("fs"),css=process.argv.slice(1).map(f=>fs.readFileSync("src/styles/"+f+".css","utf8")).join("");process.stdout.write(fs.readFileSync("src/head.html","utf8").replace("/*STYLES*/\n",()=>css))' $STYLES > "$HEAD"

# Turn the server code in src/push/ into strings the Settings page can show and copy.
node -e 'const fs=require("fs"),r=f=>fs.readFileSync("src/push/"+f,"utf8");fs.writeFileSync("src/data/push-source.js","// Built by build.sh from src/push/. Do not edit.\nconst PUSH_SQL="+JSON.stringify(r("setup.sql"))+";\nconst PUSH_TS="+JSON.stringify(r("orbit-push.ts"))+";\nconst GOOGLE_SQL="+JSON.stringify(r("google.sql"))+";\nconst GOOGLE_TS="+JSON.stringify(r("orbit-google.ts"))+";\n")'
cp src/push/*.ts src/push/*.sql push/ # keep the published copies identical to the source

# The iPhone widget: one script for the Scriptable app, made of the app's own day-planning files (so both always agree)
# plus the files in src/widget/. ORDER MATTERS here too. The Settings page shows a button that copies it.
WIDGET_FILES="
  logic/helpers.js
  logic/study.js
  logic/day-plan.js
  logic/palettes.js
  logic/term.js
  widget/connect.js
  widget/agenda.js
  widget/timeline.js
  widget/update-button.js
  widget/draw.js
  widget/start.js
"
WIDGET_JS=$(mktemp)
{ cat src/widget/header.js; echo "{"; for f in $WIDGET_FILES; do cat "src/$f"; echo; done; echo "}"; } > "$WIDGET_JS"
node -e 'const fs=require("fs"),t=fs.readFileSync(process.argv[1],"utf8");new (Object.getPrototypeOf(async()=>{}).constructor)(t);fs.writeFileSync("src/data/widget-source.js","// Built by build.sh from src/widget/. Do not edit.\nconst WIDGET_JS="+JSON.stringify(t)+";\n")' "$WIDGET_JS"
rm "$WIDGET_JS"

# All app files joined inside one { } block, so they share names without making them global.
app_js(){ echo "{"; for f in $FILES; do sed "s/__APP_VERSION__/$V/g" "src/$f"; echo; done; echo "}"; }

HEAD_SA='<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#f2f2f7"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Orbit"><meta name="apple-mobile-web-app-status-bar-style" content="default"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">'
sed -e "s|<script type=\"application/json\" id=\"claude-artifacts-manifest\">.*</script>|$HEAD_SA|" "$HEAD" > /tmp/head_sa.html
{ cat /tmp/head_sa.html; echo "<script>"; cat src/data/supabase-client.js; echo "</script><script>"; cat src/data/starter-data.js; app_js; echo "</script></body></html>"; } > index.html
sed "s/__APP_VERSION__/$V/g" src/sw.js > sw.js
if [ -f src/data/personal.js ]; then mkdir -p dist-claude; { cat "$HEAD"; echo "<script>"; cat src/data/personal.js; app_js; echo "</script></body></html>"; } > dist-claude/index.html; fi

# Syntax check every built script
for f in index.html $( [ -f dist-claude/index.html ] && echo dist-claude/index.html ); do sed -n '/<script>$/,/<\/script><\/body>/p' $f | sed '1d;$d' | grep -v '^</script><script>$' > /tmp/c.js; node --check /tmp/c.js; done
node --check sw.js
echo "built v$V"
