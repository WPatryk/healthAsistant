# Documentation impact: next-batch design session (2026-10-20 to 2026-10-21)

**Historical scope (design session):** design-only. No production source, tests, `package.json`, config or personal or medical data was changed. There were no commits, pushes, PRs or issue changes.

## Created

| File | Purpose |
|---|---|
| `docs/planning/next-batch-design/README.md` | Package index: baseline, decision log D1–D33 with provenance, assumptions (A1–A4, A6 and A7 confirmed; A5 withdrawn by D31), research track R1, alternatives, scenarios, test seams, research, review rounds and responses, next action |
| `docs/planning/next-batch-design/CONTRACTS.md` | Contracts for inputs, results, calculations, CLI, report, menu, API, dashboard and changes to existing code |
| `docs/planning/next-batch-design/IMPLEMENTATION-QUEUE.md` | Nutrition Insights groups NI-01 to NI-06, shared gates, open decisions O1–O5, deferrals |
| `docs/planning/next-batch-design/FIRST-IMPLEMENTATION-PROMPT.md` | NI-01 prompt, marked **inactive** |
| `docs/planning/next-batch-design/R1-FITATU-INTEGRATION.md` | R1 research findings and the user's decision (D34–D36). Written after review round 4. It records research and the decision only; no design contract changed. |
| `docs/planning/next-batch-design/mockups.html` | Architecture comparison and terminal/dashboard mock-ups (synthetic data) |
| `docs/planning/next-batch-design/DOCUMENTATION-IMPACT.md` | This record |
| `GLOSSARY.md` | Domain vocabulary only |
| `docs/adr/0001`–`0005` | Five decisions, each meeting all three ADR criteria |

## Updated

| File | Change |
|---|---|
| `docs/planning/NEXT-BATCH-ROADMAP.md` | Next action: explicit approval to run NI-01. The review is CLEAR (round 4). R1 is closed (D34–D36). All assumption gates are resolved. The queue maps to NI-01 to NI-06. Task 3.4 is marked deferred, with the user decision. The "must settle" list is relabelled as history, with a link to the package. Notes that PR #43's `origin/dev` base applies. |
| `docs/planning/TASK_TRACKER.md` | Current queue status. 3.4 marked **Deferred** with its revisit trigger. Iteration 2 and 3 notes record the deviations from the original task text and confirm that nothing has started. |
| `docs/planning/HYBRID_IMPLEMENTATION_PLAN.md` | New dated section listing the accepted deviations per task. Deferral banner on Day 3.4. The original task text is preserved. |
| `docs/planning/TECHNICAL_SPECS.md` §3 | Notes that the §3 interfaces are superseded by CONTRACTS.md and that the score, flags, recommendations, fuelingScore and netCalories fields are not accepted. The original interfaces are kept as history. |
| `README.md` | Documentation links to the design package and the glossary. |

These five files already had uncommitted preparation edits dated 2026-10-20 from the coordinator who prepared this session. Those edits were preserved, and this session added to them.

## Checked, no change needed

| File | Reason |
|---|---|
| `AGENTS.md` | Implementation gates are referenced, not changed. The local copy predates PR #43. The implementation docs follow the `origin/dev` pipeline (branch from `origin/dev`, PR to `dev`). |
| `agents/roles/nutritionist.md` | It still accurately describes current behaviour, because no code reads plan files yet. NI-01 must document the plan-file contract (CONTRACTS §8) when the code starts validating it. |
| `agents/tools/log-meal.md`, `agents/roles/cook.md`, `agents/workflows/plan-week.md` | They mention plan and log paths only. Nothing in them conflicts with the design. |
| `docs/planning/ITERATION_SCENARIOS.md`, `docs/planning/architecture-review.md`, `docs/planning/PROJECT_ROADMAP.md` | Historical scenario and review documents. They make no current-state claims affected by this session. |
| `docs/planning/NEXT-BATCH-ARCHITECTURE-PROMPT.md`, `docs/planning/NEXT-BATCH-PREPARATION-IMPACT.md` | Historical brief and preparation record, kept as written. |
| `docs/README.md`, `docs/GETTING-STARTED.md`, `docs/CLAUDE.md` | They describe no analyzer, menu or API commands, so there is nothing stale. |

## Changes made after review round 2 (D31–D33, 2026-10-21)

- Package changes:
  - Removed the manual-log probe from CONTRACTS §1.3 and the types.
  - Removed S13.
  - Withdrew A5.
  - Added decisions D31–D33 and research track R1 to the README and the queue.
  - Updated the NI-01 prompt, the glossary entry for *manual log*, and the roadmap, tracker and plan status.
- `agents/tools/log-meal.md` and `agents/roles/nutritionist.md` are deliberately unchanged. They still describe the manual monthly log, which agents may keep writing. Analysis ignores it (D31). R1 later closed with CSV retained (D34–D36); the existing manual logging tools remain available, and analysis still ignores their monthly logs.

## Validation

- **Links:** on 2026-10-21 a script checked every relative link and Markdown anchor in the 16 new and updated files against the files on disk. Every link added in this session resolves.
  - 30 links fail to resolve. All of them were already there: historical links in `TASK_TRACKER.md` and `HYBRID_IMPLEMENTATION_PLAN.md` that point to gitignored `.planning/` evidence missing from this checkout (Groups 04–06 and 08–15, plus multi-model-router). The roadmap already lists these as a known evidence-closure gap. They were left unchanged.
- **Commands:** none of the commands referenced in the new docs exist yet. All of them (`nutrition:analyze`, `assistant`) are labelled as future work. Existing scripts named in the queue (`test`, `type-check`, `lint`, `format:check`, `fitatu:import`) were confirmed in `package.json`.
- **Field-name checks on local data (read-only, no values printed or stored):**
  - The existing nutrition plan file has the fields CONTRACTS §1.2 requires.
  - The single stored imported log has unique in-week dates and no calorie mismatches greater than 1 kcal.
  - Stored activities files carry no energy fields.

## Limitations and incidents

- **Full zod schema check not done.** A zod check of the stored log was attempted with `npx tsx`. It failed on a Windows path-scheme error and was not repeated, because `node_modules` is not installed in this checkout. `npx` used an existing cache entry (`tsx`, cached 2026-10-19), installed nothing in the project and changed no files. The full schema check is left to NI-01 (CONTRACTS §8).
- **Independent review:** round 1 was NOT CLEAR, and every finding was addressed. Round 2 was CLEAR, and its three minor findings were applied afterwards. Round 3 reviewed the D31–D33 delta and was NOT CLEAR: one major and one minor finding, both fixed. Round 4 was CLEAR. The findings and responses are in the package README.

## Documentation publication addendum — 2026-10-21

The user authorized commit/push of the saved preparation/design documentation and requested a prompt to implement the roadmap step by step. This supersedes the design session's publication restriction; implementation remains inactive. Publication requires fresh independent review before commit; results accompany the PR.

- **Created:** `ROADMAP-KICKOFF-PROMPT.md`, the new-conversation entry point. It starts only an explicitly invoked group and retains dependencies, unresolved choices, documentation maintenance, synthetic real runs, independent review and normal-hook PR delivery.
- **Updated:** root README, package README, implementation queue, current roadmap, hybrid plan and task tracker link the kickoff and distinguish authorized documentation publication from future implementation. The R1 decision now records that the optional email is deferred. This record corrects the obsolete parallel-R1 wording.
- **Checked without changes:** CONTRACTS, glossary and ADRs keep their accepted semantics. FIRST-IMPLEMENTATION-PROMPT already contains source scope and the three root completion requirements. Root AGENTS and the router/executor skills supply workflow policy and need no edits. `docs/README.md`, `docs/GETTING-STARTED.md`, `docs/CLAUDE.md`, nutritionist/cook/log-meal/plan-week docs describe current workflows and need no new implementation commands. Historical architecture/preparation/advisory records retain their dated meaning.
- **Included for publication:** existing uncommitted preparation/design artifacts, including the dated `docs/planning/roadmap-status-2026-10-20` Markdown/HTML advisory report, relocated from `plans/` to the repository's planning-doc folder with its local links adjusted. That report is historical; the current queue and accepted contracts supersede its proposals. No source, tests, config or personal data is included.
- **Contributor families:** Anthropic wrote the saved design/preparation package; OpenAI prepared the publication/kickoff changes. The attempted default Sonnet worker hit its session limit without changing files. Fresh publication review must therefore use an uninvolved Google family. Historical Codex rounds remain evidence for the earlier design snapshot only.
- **Validation plan:** inspect the full base-to-head diff; check local links/anchors and referenced commands; exercise the existing import CLI against synthetic multi-week input and a rejection preserving saved files; run normal commit hooks. Future analysis/menu/API commands remain unimplemented, so their real-run verification belongs to their implementation groups. Record inspectable logs and snapshot hashes under `.planning/ni-docs-publication/`.

### Publication validation evidence

- Base: `origin/dev` `c59fec93abca014662ff00ead8524172493d163d`; task branch `docs/nutrition-insights-kickoff`. Existing saved docs were preserved when branching.
- `node .planning/ni-docs-publication/validate-docs.mjs`: all new local links/anchors resolve; 30 pre-existing links to missing historical evidence remain unchanged. The evidence directory contains a per-file SHA-256 publication snapshot and link report.
- Dependencies were restored with `npm ci --no-audit --no-fund` because the initial help command could not find `tsx`. Package/config files remain unchanged.
- `node .planning/ni-docs-publication/real-run.mjs`: actual import CLI, isolated temporary cwd, `TZ=Europe/Warsaw`, committed synthetic fixtures. Default multi-week import saved only 2026-01-19 and 2026-02-09 (two meals each, pinned dates/calories); no gap files. Malformed `450kcal` input exited 1 and preserved both saved files byte-for-byte. Help exited 0. Commands, outputs, fixture hashes and persisted-state hashes are retained locally.
- `npm run fitatu:import -- --help`: supported npm entry point exits 0. This documents existing import behavior; future analysis/menu/API behavior is not claimed as verified.
- `npm run type-check`, `npm run lint`, and `npm test`: passed (37 files, 1,029 tests). Normal commit hooks will repeat their required checks; hook output and final review identity accompany the PR.
- `npm run format:check`: reports 91 existing source/test formatting failures. The complete `src/`, `tests/`, package/config and lockfile diff against `origin/dev` is empty; unrelated formatting is outside this documentation task. No formatting fixes were applied to source or tests.
- Historical preparation/design/advisory HTML remains a dated artifact. This publication adds no application UI behavior and makes no fresh browser-interaction claim.
