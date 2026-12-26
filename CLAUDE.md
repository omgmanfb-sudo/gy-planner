# Rules for working on Orbit

These are gy's rules for this codebase. Follow them for every change.

## How the code is organised
Keep this app organised so a beginner can read it.
- **Screens go in `src/pages/`.** One file per page (or per tab, in a folder named after the page).
- **Shared pieces go in `src/components/`.** Anything drawn on more than one page: menus, dialogs, cards, charts, icons.
- **Saving and loading goes in `src/data/`.** Storage on the device, sync, backups, history, imports and anything sent to another service.
- `src/logic/` holds the rules and calculations that are not a screen and not saving (dates, the planner, the study queue, term dates).
- `src/widget/` holds the iPhone widget, a script for the Scriptable app. `build.sh` joins it with the app's own day-planning files from `src/logic/`, so those files must not touch the page while loading.
- `src/styles/` holds all the CSS, one file per job. Colours, text sizes and spacing are named once in `tokens.css`; use those names instead of writing new values.
- `src/app/` holds the app's frame: drawing the current page, connecting clicks to actions, and start-up.
- **One job per file.** The first line of every file says what its job is. If you can't describe a file's job in one sentence, split it.
- **No file over 300 lines.** Split by job before a file gets there.
- **Before writing anything new, check if it already exists.** Search `src/` (for example `grep -rn "name" src/`) for a helper, component or action that already does the job, and reuse it.

## Build and test
- `bash build.sh` joins the files in `src/` into `index.html` and `sw.js` at the repo root. The file list in `build.sh` is in load order, and **order matters**: a file can only use, while the page is loading, things defined in files above it. When you add a file, add it to that list.
- `node tests/run.js` runs every test (Playwright, headless Chromium). All must pass before a commit. `node tests/run.js <word>` runs only matching tests.
- Bump `src/VERSION` for each release. Version names (gy's rule, from 20 Dec 2026): the app is **v1**. A new update or a standalone fix adds to the second number (v1.1, v1.2). A fix or tweak to an earlier update adds a third number under it (v1.1.1 fixes v1.1). Only a significant update to the app moves to the next whole number (v2, v3 and so on). Earlier releases were numbered v1 to v31; v31 became v1. `docs/RELEASE.md` has the release and rollback steps; `docs/PROGRESS.md` is the development record.

## Good to know
- All files are joined inside one `{ ... }` block (build.sh adds it), so names are shared between files without being global.
- Some features extend an earlier function by wrapping it (for example `const _tv=VIEWS.today; VIEWS.today=()=>...`). Keep a wrapper in the file for its feature, and keep it below the file it wraps in the build list.
- Clicks call `ACT.<name>`, changes call `CHG.<name>` and form submits call `FORM.<name>`, matched by `data-act`, `data-ch` and `data-form` attributes. Keep each action in the file of the screen or component that shows its button.

## Privacy
- Never commit personal data. The personal seed (`src/data/personal.js`) stays out of the public repo; `.gitignore` covers it.
