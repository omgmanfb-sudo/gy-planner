# Orbit development record

Concise log of stages, decisions, tests and deployments. Newest first.

## How to build and test
- `bash build.sh` builds `index.html` and `sw.js` at the repo root from `src/` (version in `src/VERSION`).
- `node tests/run.js [filter]` runs the automated tests in headless Chromium with a fixed clock (Asia/Singapore) and synthetic data (`tests/fixture.js`). Needs Node and Playwright.
- `src/data/personal.js` (personal seed) is never committed; if present, the build also makes `dist-claude/index.html`.
- Code rules (folders, one job per file, 300-line limit) are in `CLAUDE.md`.

## v1 (20 Dec 2026): version renamed
The app is now called v1 (same code as v31). The headings below keep the old numbers. Later numbers went up with every update until v2.8. The rule since then is slower and is in `CLAUDE.md`.

## v31 (20 Dec 2026): Free study can be picked in the focus timer
- The focus timer's item list snapped back to the first chapter when "Free study (no chapter)" was picked, because the page used `||`, which treats the empty choice as "nothing chosen". It now uses `??`, like Start already did. Test added (53 tests).

## v30 (10 Dec 2026): Delete chapter fixed
Revision › Chapters › Delete chapter did nothing since v26, because the School page's "remove change" action had the same name (`ACT.chDel`) and replaced it. The School action is now `ACT.termChangeDel`. New test checks each action does only its own job. Tests: 52 passed.

## Code reorganisation (10 Dec 2026, still v29)
gy asked for the code to be organised so a beginner can read it, one folder at a time, with no change to what the app does. Rules saved in `CLAUDE.md`.
- `src/` now has `pages/` (one file per screen, a folder per page with tabs), `components/` (shared pieces), `data/` (saving, loading, sync, backups, history, imports, senders to Supabase and Google), plus `logic/` (calculations: dates, study queue, day plan, planner, term) and `app/` (frame, event wiring, start-up). 86 files, the largest 286 lines, each starting with a one-line description of its job. Code is formatted (Prettier) instead of packed onto long lines; long HTML templates are left as they are.
- `build.sh` adds the shared `{ }` block and lists files in load order.
- How behaviour was kept identical: the old code was split into its 690 top-level statements, each was given a new file, and a checker worked out every load-time dependency between statements (545 of them: definitions used while loading, functions that later code wraps, event listener order). The new file order keeps all of them, and the joined new files parse to exactly the same 690 statements as before. Done in four commits (data, components, pages, logic+app); all 51 tests passed after each.
- Found, not changed in the reorganisation (fixed in v30): the School page's "remove change" action and Revision's "delete chapter" action share the name `chDel`, so since v26 the confirm button for deleting a chapter runs the School one and the chapter is not deleted. `chAdd` has the same name clash in principle but uses ACT vs FORM, so it is fine.

## Stage 0 audit (8 Dec 2026, baseline v22)
Architecture: one block-scoped script built by concatenating ~20 files; state object `S` with 7 sections saved to localStorage and optionally synced as one JSON row per section to the owner's Supabase. Later feature packs override earlier functions (save, queue, notify, STUDY/VIEWS renderers).

Findings, by severity:
1. **High, data loss (sync):** pull replaced a whole section whenever the cloud timestamp was newer, so offline edits on one device were silently discarded if another device synced first. Uploads were unconditional upserts, so a device with a skewed clock could overwrite newer cloud data. Fixed in v23 (versioned compare-and-set writes, conflict detection, keep-both review).
2. **High, engineering:** source was not under version control (only built files were in the repo) and there were no automated tests. Fixed in v23: `src/`, `build.sh`, `tests/`.
3. **Medium, data loss (import):** import applied any JSON with a `study` key, with no validation, no preview and no undo. Fixed in v23 (validation, summary, automatic pre-import copy, Undo last import).
4. **Medium, planning:** queue ordering is absolute (Economics always after STEM lectures; partly done items always first) and cannot be overridden by exams, deadlines or weakness except via exam mode. Addressed in Stage 2.
5. **Medium:** `actions.js` is dead code (superseded by `actions_a.js`, not in the build). Removed from the source set.
6. **Low:** papers, mistakes and chapter confidence are not linked; readiness is not evidence-based. Stage 3.
7. **Low:** term-time support is a single editable "School" block; no homework, assessments or CCA records. Stage 4.
8. **Low, UX:** 17 pages; whole-page re-render on each action; accessibility not audited. Stage 5.
9. **Security check:** no secrets in client code; Supabase anon key and URL are entered by the user and stored on-device; service-role key and Google refresh token live only in Supabase (Edge Function env and a service-role-only table). OK.

## Releases
- **v23 (9 Dec 2026), Stage 1 safety foundation.** Source and tests in repo; versioned compare-and-set sync with conflict detection and a review screen (combine / keep mine / use theirs, both copies kept in history); validated import with summary, automatic pre-import copy and Undo last import; backups carry `schemaVersion: 2`; Check backup button; Settings shows sections waiting to upload. Tests: 15 passed (core 10, sync 5 with two simulated devices).
- **v24 (9 Dec 2026), Stage 2 planner.** `src/planner.js`: explainable priority score per queue item (stage, chapter order, started work with a smaller bonus for tiny fragments, subject priority High/Normal/Low where Low applies only while other subjects have lectures/worksheets left, exam proximity within 28 days, low confidence, weak paper results, weekly target shortfall, user pins); every item shows "Why". Pin and hide (with Hidden items to bring back). Weekly targets per subject with done/planned/usable time. Fill keeps a configurable buffer (default 10%) and mixes subjects between neighbouring blocks (never swapping in a Low subject). Re-plan next 3/7 days: preview of every block change and what doesn't fit, apply, undo; ticked work is never touched. Decision: replaced the fixed Economics-last rule with Low priority plus exam/weakness overrides, as the pack asked. Tests: 23 passed.
- **v25 (9 Dec 2026), Stage 3 academic evidence.** `src/academic.js`: Revision › Insights (was Timings) with a topic heatmap per chapter (recency-weighted topical paper %, faded for a single paper, grey for none, unresolved-mistake badge), per-subject readiness (coverage, recent accuracy, timed papers on time, unresolved mistakes; labelled descriptive, not a grade prediction) and up to four best next actions; timings kept below. Chapter evidence panel (from the heatmap or the ⓘ on each chapter): confidence vs paper evidence side by side, dated active-recall checks, linked papers, mistakes and sittings. Mistakes: linked to chapter, paper and mistake type, with a follow-up; states open → corrected (right on a later day) → retired; re-test history; search and filters; mistake-type breakdown. Papers: "Log a mistake from this paper" with counts. Planner already uses weak evidence (2+ papers under 55%). Tests: 29 passed (academic 6).
- **v26 (9 Dec 2026), Stage 4 school term.** `src/term.js`, new School page (after Revision). Weekly timetable of lessons, CCA, travel and other commitments (multi-day add, copy a day, A/B weeks, "also in holidays" for CCA); each takes over its time in the day plan, so capacity and planning only use truly free study blocks. Term breaks switch to the holiday template; one-off changes (no school, cancelled lesson, extra lesson). Homework (subject, chapter, due date, minutes) joins the study queue ranked by due date with a "Why", is placed before it is due, and ticking its block records time and asks if it's finished. Tests and assessments lift their subject like exams. "This week" shows free study time per day, items due and tests; a warning lists homework that may not fit before its due date. Today shows homework due within two days, tests within a week and today's changes. Backups validate the new data. Tests: 35 passed (term 6).
- **v27 (9 Dec 2026), Stage 5 UX and accessibility.** `src/quick.js`. Quick add (the + button) is one sheet for to-do, homework, test, event (with end time and how it affects the day), mistake, paper score (validated, feeds chapter evidence) and leftover; it remembers the last kind used. Today has an at-a-glance strip (homework due, mistake re-tests, missed blocks, "done?" to confirm, sync conflicts, tests within 3 days), each linking to where it is handled. Accessibility: axe-core WCAG 2 A/AA audit of every page, tab, quick-add form and dark mode, from about 280 unnamed controls and low-contrast warning text to 0 violations (every control gets an accessible name after render; darker light-mode warning colour; quick add is a real dialog with focus trap, Escape, and focus returned to the button that opened it). Performance: with 600 sittings, 200 papers, 300 mistakes and 200 planned days the slowest page renders in about 40 ms; a test fails if any page exceeds 250 ms. Tests: 39 passed (quick 4).
- **v28 (9 Dec 2026), Stage 6 gate and documentation.** No new extensions were added: the pack asks only for ones with a demonstrated need, and the open requests are covered by Stages 1–5. Offline behaviour is now tested: served over http, after one visit the app reloads, renders and saves with the network off (service worker registration now also allowed on localhost for this). Gate test: with every outside request blocked (sync, AI, Google, CDN) every page renders, planning and saving work, no errors. `docs/INTEGRATIONS.md` lists each integration's access, where secrets live, failure behaviour and off switch; `docs/RELEASE.md` covers release, data migration rules and rollback. Tests: 41 passed (offline 2).

## Production readiness review (v29, 9 Dec 2026)

### Audit result
Stages 1–6 checked against the source: each documented feature is present in `src/` (storage.js, planner.js, academic.js, term.js, quick.js) and covered by at least one test. Defects found and fixed in v29:
1. **Data safety:** `lsSet` swallowed "storage full" errors, so on a full device saves could fail silently while undo history (up to 26 full copies per section) used most of the ~5 MB browser quota. Now history is capped at about 1.5 MB, a failed save trims history and retries, and if it still fails a lasting warning tells you to export a backup. Settings shows storage use.
2. **School:** a timetabled lesson silently removed an event at the same time (e.g. a dentist appointment). Events are now always kept and clashes are listed on School › This week.
3. **School:** "No school" days still showed the term template's school block; they now use the holiday template.
4. **Planner:** if a lesson or event removed a planned study block, that item stayed "taken" and was never planned again until the day passed. Assignments now only hold an item while their block exists.
5. **Planner:** hidden homework did not appear under Hidden items, so it could not be brought back.
6. **Alerts:** with a timetable, every lesson would have produced an alert; now only the first lesson of the day (and never free periods) alerts.
7. **Alerts function:** two overlapping cron runs could send the same alert twice; alerts are now claimed atomically before sending (needs a redeploy of orbit-push, see INTEGRATIONS.md).
8. **Security hygiene:** the test hook `window.__orbitEval` was present on the live site; it now exists only on file:// and localhost.
9. **Text:** the Exams card still described the old exam-mode ordering; updated to the current behaviour.

### Timetable optional (your 9 Dec request)
No timetable is needed. Without one, nothing is invented: term days use your term template, its school block is labelled **estimated** on Today, School › This week marks each term day *estimated* or *confirmed* with "≈" on estimated free time, and Today's strip says study time is estimated. When you add a timetable later, the template's placeholder school block is replaced by your lessons (gaps up to 2 h become free periods), only clashing future study blocks are re-planned, and chapters, sittings, papers, mistakes, homework, targets, ticks and events are untouched (tested).

### Added
- Homework and tests are sent to Google Tasks with due dates.

### Tests (all run in headless Chromium, Asia/Singapore, fixed clock)
51 passed, 0 failed. New: timetable-free planning, adding a timetable later without data changes, clashes and no-school days, quiet lesson alerts, Google payload with homework, hidden homework restore, no sideways scrolling at iPhone width (375 px) on every page and tab, full backup restore into a brand-new device, service worker update replacing the old version and cache, sync "keep mine", storage-full handling. axe-core WCAG 2 A/AA: 0 violations (light, dark, quick add).

### Deployment history
v23 2c19b58 · v24 c36d800 · v25 c48a25d · v26 5e642b6 · v27 f219498 · v28 55bb1fa · v29 01009b9: each verified as "completed success" on the GitHub Pages deployment run. The live github.io page itself cannot be fetched from the development environment, so live checks are by deployment status only.

### Manual verification still required
- Push alerts end to end on your iPhone, and redeploy orbit-push for fix 7 (steps in INTEGRATIONS.md).
- Google Calendar/Tasks connection (blocked earlier by Google's testing mode; steps in INTEGRATIONS.md).
- A quick look on a real iPhone (Safari/WebKit): tests use Chromium at iPhone width, not real Safari.
- 36 imported chapter statuses still marked "done?".
- The copy of Orbit inside Claude (artifact) is still v22; use the installed app.

### Outstanding known limitations (not defects)
Closed-app alerts cover 3 days ahead; Google sync is one-way.

### Recommended future improvements (only if they prove needed during term)
- Once the real timetable is in, check a full school week's free-time numbers and adjust the term template (e.g. travel, CCA).
- If exam weeks feel crowded, add a per-day study cap for exam days.
- Real-device Safari test pass after the first week of term.

## v1.1: iPhone widget (22 Dec 2026)
- Orbit is a web app, and iOS does not let web apps make widgets. The widget is a script for the free Scriptable app, so it needs no Claude and no app store release. Settings › iPhone widget copies it with the project address filled in.
- It signs in to the same Supabase account and only reads. `build.sh` builds it from the app's own `src/logic/` day-planning files plus `src/widget/`, so the app and widget cannot disagree about a day.
- The palettes moved from `theme.js` to `palettes.js` so the widget can use your chosen colours. No behaviour change.
- Tests run the copied script in a stand-in for Scriptable (`tests/scriptable-mock.js`). Not verified on a real iPhone: layout and iOS refresh timing (steps in INTEGRATIONS.md).

### v1.1.1: a tap on the widget opens Orbit (22 Dec 2026)
- iOS sends every https link from a widget to the browser and has no supported way to open a Home Screen web app. The undocumented `webapp://` link works on some versions only (public reports from 2025 and 2026 conflict), so it is off unless the widget's Parameter is `app`. Not verified on a real iPhone.
- While the widget needs a sign-in or shows an error, a tap still runs the script in Scriptable.

## v1.2 (22 Dec 2026): Free study sittings and TYS time in Insights
- Stopping a Free study timer opened "Log a sitting" on the first subject and chapter, with no way to log it as free study. The log window now has "No subject", "No chapter" and a "Free study" type, and a Free study timer fills them in. Sittings with no chapter read "Free study" instead of "(removed chapter)".
- Insights › Your pace now has TYS rows (pace per question when question ranges are logged, otherwise average time a sitting) and a Free study row. TYS estimates in the queue use your TYS pace once a chapter's TYS total and ranges are logged; otherwise they stay at 2 h.
- Weekly review labels time with no subject as Free study. 3 new tests (62 in all).

## v1.3 (23 Dec 2026): safe timetable edits from outside the app
For slot labels changed straight in the `planner` table by something other than Orbit.
- **Combine both** now compares each side with the last version both had (`gyplanner:basecopy:<section>`), so a label changed elsewhere is no longer replaced by this device's old one, and deleted items stay deleted. A slot's task code, label and subject are never mixed. Without that copy (first sync after updating, or storage full) it combines as before. The code is in `src/data/merge.js`.
- A plan that arrives by sync now refreshes the queued reminders and Google. Reminders are uploaded only if they differ from what is queued. Orbit still has to be open on a signed-in device for this to happen.
- A slot whose task code has an unknown type (not `lec`, `ws` or `tys`) no longer stops Orbit from opening the day after. If saved data ever does stop the first page, sync still starts and a message shows.
- The published v1.2 files still said v1.1.1, because they were built before the version was raised. This build corrects that.

## v1.4 (25 Dec 2026): add your own subjects
- There was no way to add a subject except "Start blank" on an empty Orbit. Revision now has "+ Subject" (and Settings has "+ Add subject"), with name, syllabus code, colour, lowest priority and a chapter list you can paste, one per line. Pasted chapters can start as not started, lectures done, or lectures and worksheets done. "Edit" on a subject changes the same things and adds more chapters. The dialogs are in `src/components/subject-form.js`.
- An empty Orbit now starts with this dialog instead of a subject called "New subject".
- Removing a subject keeps its name in `S.study.gone`, so sittings, papers and mistakes left behind still say what they were for. Older versions ignore it.
- "Will I finish", the Schedule note and the AI summary said "STEM" and "Economics" in fixed words. They now name the subjects marked lowest priority.
- Adding a subject does not change days already planned. 4 new tests (72 in all).

## v1.5 (26 Dec 2026): taller iPhone widget
- The widget now has a layout for Scriptable's `extraLargePortrait` size, which fills a Home Screen page on iOS 27 and later (Scriptable 1.8.3 or later).
- The large size used to stop at 10 lines and leave space at the bottom. The list now works out how many lines fit, closes the gaps on a busy day so more of today shows, and fills spare room with tomorrow. Times like 10:35am are no longer cut off.
- The large size was confirmed on a real iPhone from gy's screenshot; the extra large one has only been tested in the stand-in.

## v1.6 (26 Dec 2026): calendar-style iPhone widget
- The large and extra large sizes now draw the day like Apple Calendar: two columns of hours, each block as tall as it is long, and a red line at the current time. Large shows 12 hours around now; extra large shows the whole day. Overlapping blocks sit side by side. The code is in `src/widget/timeline.js`. Small, medium and Lock Screen sizes are unchanged.
- iOS limits widget updates to about 40 to 70 a day (Apple's figure), so the line cannot move every minute. The widget asks for an update every 15 minutes and at each block change, ↻ updates it on a tap, and a clock at the top ticks by itself (a timer counting from midnight, which iOS keeps live).
- Colours are drawn see-through so one picture works in light, dark and tinted modes. Tested in the stand-in only, not yet on a real iPhone.

## v2 (27 Dec 2026): new design for every device
Built from the apple-design skill (github.com/dickwu/apple-design-skill). Same features and same saved data.
- **System**: all CSS moved from `head.html` to `src/styles/` (joined by `build.sh`). `tokens.css` names every colour, text size, touch size and corner. System font, so nothing loads from Google unless you pick Figtree. Text follows the iPhone and iPad text size setting.
- **Meaning of colour**: indigo is something you can press, yellow is now. Subject colours are only for subjects. The old yellow is still there as "Highlighter".
- **Orbit's own part**: the card at the top of Today draws your day as a 24-hour orbit (midnight at the bottom, noon at the top). The planet shows the time left, the yellow dot is the time now. The focus timer uses the same ring. Code in `src/components/day-dial.js`.
- **Navigation**: iPhone has a floating tab bar with the add button beside it. iPad has the tabs along the top and a button for the sidebar. Mac and PC have a sidebar you can hide.
- **Dialogs**: sheets on iPhone that you can drag down, cards elsewhere, always with a close button. A tap outside no longer throws away what you typed.
- **Timetable**: finished blocks at the start of the day fold into one line. Schedule, chapters, trades, sleep and habits no longer run off the side on iPhone.
- **Updating**: `settings.ui.look` marks the move. Only the old default colour and font change, once; anything you chose stays.
- Fixed on the way: the 16-week grid in Weekly review wrapped wrongly because two rules shared the name `.heat`.
- 6 new tests (80 in all) in `tests/design.test.js`. Checked in Chromium at iPhone, iPad, Mac and small window sizes in light and dark. Not yet checked in Safari on a real iPhone, iPad or Mac.

## v2.1 (27 Dec 2026): text size is set per device
- Appearance › Text › Size is now saved on each device (`gyplanner:textsize`) and no longer syncs, so a computer can use Large while an iPhone uses Normal. Everything else in Appearance still syncs. Code in `src/data/text-size.js`.
- **Updating**: each device keeps the size it was showing. The old synced value (`settings.ui.size`) is only read that once, and is left in place. New devices start at Normal. Reset appearance puts the text size back to Normal on that device only. Backups do not carry the text size.
- 1 new test in `tests/sync.test.js` (81 in all).

## v2.2 (27 Dec 2026): the running focus timer shows on Today, and Mark done can be undone
- After Start focus, Today still offered "Start focus" as if nothing was running. The top card now says In focus (or Paused, On a break, Time's up), counts down each second, and has Stop & log, Pause and Open timer. The block's row in the timetable says In focus too. Timers started on the Focus page or on another device show the same way. Code in `src/components/night-card.js` and `src/logic/focus-clock.js`.
- Mark done in the top card now turns into a green Done, and pressing it again takes the tick back. Before, nothing in the card changed. A sitting you saved in the log dialog stays if you undo the tick.
- Starting a block while a timer was running silently replaced it and lost its time. It now keeps the running timer and opens it.
- When time runs out on Today, it tells you and waits for Stop & log. It does not save anything by itself, so two devices left open on Today cannot make a sync conflict or log a sitting twice.
- Timers started from a block carry two new optional fields, `day` and `block`. Older versions ignore them.
- 7 new tests in `tests/focus.test.js` (88 in all).

## v2.4 (27 Dec 2026): several alerts per slot
- Settings › Alerts has a chip for each time (at the start, 5, 10, 15 or 30 minutes before) and a box for any other, up to 5 per slot. None picked means no alerts. Everyone starts with their old "minutes before" plus one at the start.
- Stored as `settings.alertTimes`, a list of minutes. `alertTimes()` in `src/logic/alerts.js` reads it and falls back to the older `alertMins`. The picker is `src/components/alert-times.js`.
- Alerts when Orbit is closed follow the same times. The Supabase function did not change, so it needs no new deploy.
- Changing the plan in the same half minute as an alert could send that alert twice. An alert that is already due is now left alone when the queue is refreshed.
- 4 new tests (94 in all).

## v2.3 (27 Dec 2026): the iPhone widget shows start and end times, and a clearer update button
- Each block in the large and extra large widget shows its start and end, such as 9:25–11:20am. Small and medium do too. A block under about 25 minutes has them on the right of its title. A short block beside an overlapping one has room for its title only. Lock Screen sizes still show the start only.
- gy's screenshot of a real iPhone showed the time on the red line and labels like 10am cut off. The label column is wider.
- A 10-minute break was stretched to 15 minutes, so it overlapped the next block and squeezed it to half width. Short blocks now keep their real length.
- `fR` in `src/logic/helpers.js` writes a start and end.
- The update button is a 22-point circle (it was a 12-point letter). Each tap turns the arrow a quarter and makes it green until the next automatic update. iOS fades between the two pictures; Scriptable offers no other animation, and nothing can move while the update is loading. After a tap the widget waits 4 seconds for the plan, not 10, then uses the saved copy. Code in `src/widget/update-button.js`.
- 2 new tests (90 in all).

## v2.5 (28 Dec 2026): the Trading journal and Capital pages are gone
- gy tracks money in Sprout now, so both pages came out of the menu, along with their Quick add buttons, the Trading card in Weekly review and the capital total in the AI summary.
- **Saved data is kept.** `trading` and `capital` stay in `SECS`, so what was saved still syncs and is in every backup, and going back to v2.4 brings the pages back with their contents. Nothing writes to them any more.
- If either page was the start page or a phone tab, a standard page takes its place (`GONE` in `src/logic/palettes.js`).
- Timetable blocks of the kinds Trading and Journal are part of the schedule and still work.
- 1 new test in `tests/core.test.js` (95 in all). Checked in jsdom, not a real browser: 87 pass, and the other 8 need a browser and fail the same way there for v2.4.

## v2.6 (28 Dec 2026): removing or moving a chapter carries everything with it, and fairer Patterns
- **Chapters.** Removing or moving a chapter used to renumber only sittings, mistakes and timetable slots. Papers, homework, pins, recaps and a running timer now move too (`src/data/renumber.js`, moved out of `src/logic/study.js`). A removed chapter's sittings, mistakes, papers and homework stay without a chapter, its pins and recap go, and slots you ticked stay on their day. Links that were already wrong before this version aren't guessed at.
- **Undo.** Removing a chapter shows one Undo that puts Revision, Schedule and Logs back together. It refuses if any of them has changed since. A copy of each goes to Undo and history first, and a copy kept on purpose is no longer written over by the next save.
- **Known limit:** chapters have no permanent id. If two devices change Revision while apart and you choose "Combine both", records added on the other device can keep the old chapter number.
- **Patterns** start from your first sitting or ticked study block, not 60 days back. Sleep doesn't set the start, because Apple Health can bring in older nights. No best or worst day is named when they are equal.
- The old "Calendar sync: Not connected" notice in Settings is gone. The Google Calendar and Tasks card and its settings are unchanged. Driving no longer names a fixed date, and reads properly with no test date.
- 9 new tests in `tests/chapters.test.js` and `tests/patterns.test.js` (104 in all). They fail on v2.5. Checked in jsdom, not a real browser: 96 pass, and the other 8 need a browser and fail the same way there for v2.5.

## v2.7 (29 Dec 2026): fixes from the first full review
All seven numbered findings of the v2.5 review, and its five small ones.
- **Timetable:** ticking several days for one lesson saved only the last. Boxes that share a name now reach the form's action as a list (`src/app/events.js`).
- **Study time counted twice:** Mark done no longer asks for the time when a sitting already covers the block, or while its timer runs (`src/components/block-row.js`). A few minutes running over from the block before don't count as covering it.
- **Undo and history:** a copy kept on purpose is never written over. One is kept before restoring, and before deleting homework, a paper, a mistake or a sitting. What an update from another device replaces goes to history too. The list in Settings leaves out only the version you have now (it used to leave out the newest copy, whatever it was).
- **Offline:** an error page is never shown over, or saved over, a saved copy, and Orbit opens the saved copy after 4 seconds without an answer (`src/sw.js`).
- **False "changed on another device":** each upload is noted before it is sent (`sent` in the sync bookkeeping, on this device only). If the server holds one of those, it counts as uploaded. Limit: if another device then changes that version before this one reconnects, it is still flagged.
- **Homework time:** the timer and the queue's Log button use the homework's own subject. Sittings have a new kind, `hw`, with the homework's id in `hw`, and its time follows them when they are edited or deleted. A ticked homework slot remembers the minutes it added in `counted`.
- **Recap dates** are set by the change that finishes a chapter, not by opening Leftovers. One chapter finished on its own is due a week later; several at once are spread over two weeks, as before.
- **Small:** an event that takes over a slot shows once on Today; papers are named by their type; a day that is over can't be filled or re-planned; with no term start date, days stay in the holiday plan; the sync library is fixed at supabase-js 2.121.0.
- 20 new tests (124 in all), all passing in headless Chromium. Safari and the live sync service were not tested.

## v2.7.1 (29 Dec 2026): Mark done asks about time that isn't logged yet
- In v2.7 any short sitting inside a block stopped Mark done from asking. Now it asks when less than half of the block so far is logged, and fills in only the longest stretch without a sitting. A ticked homework slot adds the time its sittings left out (`unlogged` in `src/components/block-row.js`).
- An import that fails partway can't leave recap dates switched off.
- Tests seed their data once even if a busy browser loses a store on reload. 2 new tests (126 in all).

## v2.8 (29 Dec 2026): the focus timer flies through space
- The timer page and Today's "In focus" card show a moving space scene. You wait in orbit, blast off on Start, watch the next place grow while you study, and brake into orbit as the timer reaches zero. The break is spent there, and the next session leaves from that place. The first one ever leaves from Earth.
- (Now 311, see v2.11.) 24 places: Earth, 12 others in the solar system, 7 planets around other stars, a star, a nebula, the black hole at the centre of our galaxy and the Andromeda Galaxy. The next one is random, and all come up once before any repeats. To add one: `src/logic/places.js` for its name and distance, `src/components/space-looks.js` for its look.
- The stopwatch reaches a place every hour and flies on.
- `S.logs.places` is the log of places reached: `{ id, k, t }`. Only sessions that ran to the end count, or whole hours on the stopwatch. The id comes from the trip, so two devices never count one arrival twice. The timer keeps its trip in `S.logs.timer.trip`; a timer started before this update has none, flies from Earth to Mars and isn't logged.
- `src/logic/flight.js` holds the launch and landing second by second. The picture (`space-view.js`, `space-canvas.js` and the shader files) and the sound (`space-sound-recipe.js`, `space-sound.js`) both follow it, so they stay together. There are no picture or sound files.
- The sound starts off and is remembered on each device (`src/data/timer-sound.js`). A button fills the screen; Escape or another page leaves it.
- It stands still while paused (since v2.11.1 only the stopwatch does). With animations off in Appearance, or reduced motion on the device, nothing shakes, zooms or streaks. A device without WebGL shows a plain dark card.
- `tests/harness.js` turns the drawing off unless a test asks for it (`gl: true`).

## v2.8.1 (30 Dec 2026): the focus timer shows the same time on every device
- **Cause.** A running timer is saved as the moment it started, and each device subtracted that from its own clock. gy's computer runs 4.4 seconds ahead of the sync server (measured on 30 Dec), so it always showed about 5 seconds less than the iPhone.
- **Shared clock.** Every device now counts with the sync server's clock (`src/data/shared-clock.js`). Each answer from Supabase names the second it was written in. A few answers together give the difference to about a tenth of a second. Nothing changes in Supabase. The difference is remembered on the device (`gyplanner:clock`) for opening offline, and measured again if the device's clock is changed. Without sync, the device's own clock is used, as before.
- The seconds now change at the same moment on every device. Before, each page ticked from when it was opened, which could look up to a second apart.
- **The end of a session.** With clocks that agree, two devices on the timer page would reach zero together, both ask to log the sitting, and clash. The timer now notes which device last started it (`dev`, a random name from `src/data/device-id.js`). That one moves on to the break. Another device does it only after 5 seconds without word from it.
- Version numbers go up more slowly from this release (`CLAUDE.md`).
- 3 new tests in `tests/sync.test.js`, with two devices whose clocks are 4.4 seconds apart.

## v2.8.2 (30 Dec 2026): space behind Today's card all the time
- With no timer on, Today's top card shows the place your ship is parked at (the last one reached, Earth at first). The timer page already did this.
- The scene's drawing programs are now made in the background where the browser can, so opening Orbit doesn't wait for them. The scene fades in over the night colours, and a device that can't draw it keeps those.
- With no timer on, it draws about 16 pictures a second and rests after a minute without a touch, to save battery.
- Fixed: waiting on the timer page slowly made the scene blurrier, because the slower drawing there was mistaken for a slow device.

## v2.9 (30 Dec 2026): reward animations
- **What plays.** A tick gets a small spark. Logged time gets a comet that joins the ring on Today's card, with your minutes and a phrase. Finished work, a study streak milestone or the day's planned hours fill the screen: a supernova, a rocket launch or an aurora. About one in six sessions of 25 minutes or more is followed by a rare sight, at most once a day. There are five to collect.
- **It must be earned** (`src/logic/wins.js`). `src/components/rewards.js` wraps the few actions that can earn something, and compares your data just before and after. So importing, undoing, syncing and changes from another device never play anything. Finished work needs time logged for it (a paper needs a score or a time). The day's hours need all of the plan done and at least half of it logged, not only ticked. Editing a sitting plays nothing.
- **Once only.** `S.logs.wins` (`{ id, t }`) remembers each big win and habit milestone, and `S.logs.sights` (`{ id, k, t }`) the rare sights. Both sync. A sight's id is its date, so two devices can't have one each.
- **Only the biggest plays.** Other big wins of the same action are named on the same screen. A tap or any key closes it, and it closes by itself after about 5 seconds.
- **Kinder study streak** (`src/logic/streaks.js`). A day still counts at 80% of its plan. A day with no study planned now passes, and one missed day a week is forgiven. The weekly review shows the best streak too. Milestones: 3, 7, 14, 30, 50, 100, then every 50.
- **Phrases** (`src/logic/praise-lines.js`): 217, sorted by moment. None comes back until the rest of its group has been seen on that device. Appearance > Rewards > Phrases hides them or adds your own (`S.settings.praise`).
- **Settings** in Appearance: All, Small only or None (synced), and sounds (off at first, per device). With animations off or reduced motion, a still picture shows the same words. In the last hour before the timetable's sleep slot everything is dimmer, shorter and silent, and no rare sight comes.
- The scenes are drawn by shader code (`reward-shaders.js`, `reward-sight-shaders.js`, `reward-sight-shaders2.js`) and the sounds are made on the device (`reward-sound.js`). There are no picture or sound files. A device without WebGL shows the words on a dark screen.
- A rare sight is saved when it opens, not when it is picked, so one that never got to play isn't used up.
- 13 new tests in `tests/rewards.test.js`.

## v2.10 (30 Dec 2026): Sky, your study as a night sky
- A new page, Sky. Every logged session of 10 minutes or more is a star in its subject's colour, and longer sessions are brighter. Past sessions are included. A finished paper or homework is a star with four rays. Nothing is saved for it: the sky is worked out from your sessions, so deleting a log takes its star away.
- Every chapter has a real constellation (`src/logic/figures.js`, 24 of them). Its sessions take the constellation's own places first and then gather around it. When lectures and worksheet are both done, the stars join up. A chapter that was already finished starts complete, with small pale stars where no session was logged.
- Each subject has its own part of the sky (`src/logic/sky-map.js`). Tap it, or its name, to go closer. Tap a star for its subject, date and time, or a constellation for its chapter. Escape or All goes back. The same facts are written in a list below the picture, for screen readers and keyboards.
- The first visit plays the whole sky from the first star to today, and Replay does it again. After that, only what is new since you last looked on this device lights up (`gyplanner:skyseen`).
- `src/pages/sky/picture.js` draws it on a plain canvas. The empty night behind it is drawn once with shader code (`shader.js`). It rests after a minute without a touch. With animations off or reduced motion nothing moves, and there is no replay.
- A big win for a chapter whose lectures and worksheet are now both done says that its constellation is joined up.
- 7 new tests in `tests/sky.test.js`.

## v2.11 (31 Dec 2026): 311 places to reach, and a focus timer you can change
- **Places.** 311 real places in 37 sets of 4 to 10 (`src/logic/places/`: one file for each part of space, `sets.js` for the sets, `distances.js` joins them). Planet data comes from the NASA Exoplanet Archive. More than 100 of the one-line facts were read again on Wikipedia pages, starting with the surprising ones and those with a number. To add a place: its line in `src/logic/places/`, a set in `sets.js`, and a look in `src/components/looks/`. Never change an id, because saved logs use it.
- **Surprises.** The next place comes from the first three unfinished sets (`openSets` in `src/logic/trip.js`), so a set is finished before long. Finishing one opens the next. During the trip only the kind of place shows ("A moon"). Its name and fact come up at the landing. Places reached before this update count.
- **Places page** (`#places`, opened from the timer page): every place, with a filter and a search. Unexplored ones are dark outlines. The pictures are drawn on the device by the same shader code as the trip (`src/components/place-pics.js`), a few at a time and only near the screen.
- **A finished set** gets a full-screen win (`type: 'set'` in `src/logic/wins.js`) when the session is logged, and a gold badge.
- **Changing the end** (`src/logic/timer-length.js`, `src/components/timer-end.js`): 5 minutes more or less, or an exact time by pressing the clock, on the timer page and on Today. The trip stretches or shrinks; the timetable doesn't move. A session can't be made shorter than 10 minutes.
- **Finished early** (from 10 focused minutes) lands at the new place and logs only the time studied. `T.fin` holds those seconds; the timer then runs 14 more seconds for the landing. Stopping before 10 minutes reaches nothing.
- **Extra time.** A study slot no longer ends at zero. It lands, then counts up until you stop it, and all of it is logged. After more than 30 extra minutes it asks whether to log until the planned end or until now. If the next study slot has begun, one button logs the last one and starts it.
- A 25, 50 or 90 minute timer still goes to its break by itself. Fixed: when Orbit was closed at that moment, the time until you opened it again was logged too.
- 15 new tests, in `tests/places.test.js` and `tests/sync.test.js`.

## v2.11.1 (31 Dec 2026): split a log between chapters, and pauses that don't stop the countdown
- **Splitting a sitting.** "+ Another chapter" in the log dialog divides the sitting into parts (`src/components/split-log.js`), for a new one or an old one (Revision > Insights > Edit). Each part has its own subject, chapter, type, minutes, pages and note, and is saved as a sitting of its own, so pace, progress and the Sky need no changes. Changing one part's minutes takes them from the next, so the total stays right (`src/logic/split-sitting.js`). A timer sitting is cut where that much focus was reached; the first part keeps the pause reasons. A split session gets one reward, and splitting an old one gets none.
- **Pausing a countdown.** A study slot or a 25, 50 or 90 minute timer now keeps counting down through a pause, so it ends when planned and the ship flies on. Only focused time is logged. In `src/logic/focus-clock.js`, `ran` is the time on the clock and `elapsed` the focused time. The stopwatch and a break still stop when paused.
- A trip that ends on time counts only with 10 focused minutes in it (all of them for a shorter timer), so a timer left paused reaches nothing. The question about long extra time counts only focused extra time.
- Fixed: picking another chapter in the log dialog kept the first chapter's total pages, and saving gave them to the new one.
- If a timer was paused when it ran out, the next round doesn't start by itself after the break. A log that is still open is never replaced: the clock waits at zero until it is saved or skipped.
- 12 new tests, in `tests/split.test.js` and `tests/focus.test.js`.
