# Orbit development record

Concise log of stages, decisions, tests and deployments. Newest first.

## How to build and test
- `bash build.sh` builds `index.html` and `sw.js` at the repo root from `src/` (version in `src/VERSION`).
- `node tests/run.js [filter]` runs the automated tests in headless Chromium with a fixed clock (Asia/Singapore) and synthetic data (`tests/fixture.js`). Needs Node and Playwright.
- `src/data.js` (personal seed) is never committed; if present, the build also makes `dist-claude/index.html`.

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
