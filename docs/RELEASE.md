# Releasing, migrating and rolling back

## Release
1. Edit `src/`, bump `src/VERSION` (rules in `CLAUDE.md`: the last number for a fix, tweak or small addition, the middle one only for a whole new feature or screen).
2. `bash build.sh` then `node tests/run.js` (all must pass).
3. Commit and push to `main`. GitHub Pages deploys automatically; confirm the "pages build and deployment" run shows success (`gh api repos/<owner>/gy-planner/actions/runs?per_page=1`).
4. Devices pick up the new version on next open (the page is network-first; the service worker cache is versioned and old caches are deleted).

## Data migrations
- Backups carry `schemaVersion` (currently 2). New fields are always optional and added lazily (for example `S.study.hw`, `S.sched.term`), so older backups import unchanged and older app versions ignore fields they don't know.
- Import validates shape first, saves an automatic pre-import copy, and offers Undo last import.
- Never remove or rename a stored field in place: add the new one, read both, and drop the old one only after a release that no longer writes it.

## Rollback
- **App:** `git revert <commit>` (or revert a range), rebuild, run tests, push. Pages redeploys the previous behaviour within minutes. Data is untouched by app rollbacks because older versions ignore unknown fields.
- **Data on a device:** Settings › Undo and history keeps copies before imports, conflict resolutions and deletions; Undo last import restores the pre-import copy; any exported `orbit-backup-*.json` can be imported.
- **Cloud data:** each section is one row; a device with good local data can re-upload with "Upload now". Take a backup export before any manual change in Supabase.
- **Edge Functions:** redeploy the previous `push/*.ts` from git history. Turning a function off does not affect the app's core features.
