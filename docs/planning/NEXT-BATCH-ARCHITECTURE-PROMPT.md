# Resolve the next batch's architecture and design

Execute this prompt in a **separate design conversation**. Preparing or reading it does not start implementation. The outcome is a user-confirmed, independently reviewed design package that another implementation conversation can execute without inventing product rules.

## Scope and authority

Work from the actual repository root. Read current `AGENTS.md`, the model-router skill and any explicit model instructions in the session. Use supported T3 delegation for the research/design/review subtasks below; discover its live model catalog and follow the current project routing and contributor-family rules. Exclude Fable. Use fresh contexts for alternative designs and independent reviews; retain task IDs and contributor provenance. This prompt does not introduce a model-policy override or authorize a dual audit.

This session may read source/tests/config and edit planning/design documentation. Keep production source, tests, package/config files and personal/medical data unchanged. Use synthetic scenarios. Do not install packages, run billable experiments, perform live remote writes, publish issues or start implementation conversations. Proposed interfaces belong in design documents, not source files. This prompt grants no merge or automatic implementation permission.

Checked baseline on 2026-10-20: master `bd74c5edd11b6d08125749e80f7a0007d9e795c0`; dev `a12f9348d7f0ce3947b04c7f825b7faa1e9445c6` contains that master revision. Recheck remote/local state; these are checkpoints, not instructions to reset or switch a shared checkout. Preserve unrelated and uncommitted work.

All 18 architecture-repair groups / 25 tickets are merged. Product iteration 1 is complete in the task tracker. Iteration 2 (nutrition analysis and enhanced terminal interface) and iteration 3 (application dashboard) each retain ten unfinished product tasks. Historical verification gaps are a separate closure queue, not missing feature work. Do not reopen or reimplement the repair batch without contradictory evidence.

## Skills and when to apply them

First read `C:/Users/wiecz/.local/share/mattpocock-skills/CODEX.md`. Then load the actual installed skills from `C:/Users/wiecz/.agents/skills/`; use the `mattpocock-skills:` namespace in Codex. If paths moved, discover the installed locations. Missing required skills must be reported, not silently replaced with an invented workflow.

| Skill | Apply it to | Completion evidence |
| --- | --- | --- |
| `mattpocock-skills:grilling` | Product choices and the design tree, in dependency-aware rounds | Each decision has the user's answer/provenance or an explicit deferral; final shared understanding confirmed |
| `mattpocock-skills:domain-modeling` | Precise terms, edge-case scenarios, glossary and consequential decisions | Domain terms defined; qualifying trade-offs captured as ADRs using its formats |
| `mattpocock-skills:codebase-design` | Small interfaces, module responsibilities, seams and adapters | Alternative interfaces compared using depth, locality and seam placement |
| `mattpocock-skills:writing-for-agents` | Decision package and future implementation briefs | Ordered steps, explicit scope, testable completion criteria and conditional references |
| `mattpocock-skills:tdd` | Agreement on the future test seams and acceptance examples | User-confirmed public interfaces with what each test seam catches and misses; no implementation tests written here |
| `mattpocock-skills:research` — conditional | A decision depends on an external fact, library capability or scientific basis | A background read-only researcher produces primary-source citations and limitations |
| `mattpocock-skills:prototype` — conditional | A concrete unresolved state/interaction question cannot be settled from code and examples | Named question, isolated throwaway evidence, observed result and decision; not production acceptance proof |

Read referenced `DESIGN-IT-TWICE.md`, glossary/ADR formats and the relevant prototype branch when used. Do not invoke every skill as ceremony. No existing glossary/domain config was found at preparation; check again before creating one. Check `docs/agents/{domain,issue-tracker,triage-labels}.md`, root CLAUDE config pointers, GLOSSARY/GLOSSARY-MAP and ADR folders if present. Absence alone does not justify adding tracker configuration or migrating documents.

## A. Establish what exists

1. Inspect status/diff, actual branch/base and current roadmap/tracker. Read [current delivery and next queue](NEXT-BATCH-ROADMAP.md), [hybrid plan](HYBRID_IMPLEMENTATION_PLAN.md), [tracker](TASK_TRACKER.md), [technical specs](TECHNICAL_SPECS.md), relevant package scripts/types/parser/repository/weekly-storage/callers/tests and agent import/nutrition provenance guidance. Treat old checkboxes, example paths and six-week estimates as evidence to reconcile, not unquestioned current requirements.
2. Inventory implemented behavior versus schema-only scaffolding. Daily totals, macro ratios, weekly averages, import persistence and daily/weekly/correlation schemas already exist. Nutrition analyzers, their command/reports, the Ink menu, API server and application dashboard do not exist at the preparation checkpoint. Verify rather than duplicate them.
3. Trace nutrition intake and training data from entry point to stored files and consumers. Preserve local-calendar semantics, imported-versus-manual provenance, existing filenames, JSON storage and coach-plan priority unless a real trade-off is explicitly decided. Read representative existing tests; distinguish user behavior from mocks.

Done: a concise evidence map pins the inspected revision, existing modules/interfaces and actual gaps. Delegate fact discovery when needed; ask the user for decisions, not facts available in the repository.

## B. Resolve the product and domain decisions

Use **grilling** to build a design tree and ask the currently answerable frontier in rounds, with numbered questions and a recommended answer for each. Wait for the answers that dependent choices require. Keep product choices understandable in everyday language. Capture answers as they occur with **domain-modeling**. A suggestion, silence, or elapsed time is not user acceptance. Existing explicit answers remain authoritative; do not re-ask confirmed personal facts.

Resolve these branches with concrete synthetic examples:

- **First deliverable:** daily analysis against explicit targets, then weekly analysis/reports, then training/intake comparison. Confirm the useful output and first-session scope; tests accompany each feature. Treat a thin command from 2.5 as partial delivery, not completion of every report feature.
- **Domain language:** intake, target, observed day, complete/partial logging, missing day, logged zero intake, nutrition week, consistency, estimated expenditure, score and recommendation. Keep the glossary free of implementation details.
- **Targets:** source and typed input, effective dates, per-day/weekly overrides, validation, zero values and absent targets. Decide how to supply targets without guessing personal values from prose or an old phase.
- **Calculations:** units, macro-ratio denominator, rounding/tolerance, variance sign, score/flag formulas and weights, thresholds and explanation. Decide whether scoring is desirable; if deferred, specify the deliberate schema/criteria change for approval rather than inventing a score to fit the current schema.
- **Incomplete history:** missing days and prior weeks, whether averages use logged days or all seven, coverage shown to users, zero-denominator handling, optional fiber and contradictory totals. Define unavailable/not-applicable states without pretending missing data is zero.
- **Training comparison:** join keys, week boundaries/timezones, actual versus planned load, measured versus estimated calories, baseline energy input, units and provenance. Distinguish association from causation and avoid false precision. Research any scientific assumption before adopting it; this is software design, not personal medical advice.
- **Storage and consumers:** ownership of raw intake, targets and derived results; versioning/recomputation, overwrites, atomicity/preservation, corrupt-file errors, output paths and agent consumption. Imported weekly totals and monthly manual notes must not be double-counted.
- **Terminal experience:** commands/flags, date/week selection, input validation, readable results, report format, actionable failures/exit codes, noninteractive compatibility and how a later menu calls the same behavior.
- **Web scope:** settle the read-only MVP versus task 3.4 write/actions contradiction. Identify the minimum data contract, local access/privacy model and error states. If actions are deferred, state the revisit condition; if included, define job state, concurrency, cancellation, credentials and write protections before calling that scope ready.

Done: the first batch has no unanswered blocking product rules. Later decisions may be explicitly deferred with an owner/revisit trigger and proof they do not block the selected batch. Do not force detailed implementation design for distant optional features.

## C. Compare architecture alternatives

After the relevant product decisions settle, apply **codebase-design / Design It Twice** to the nutrition analysis interface. Present constraints and caller examples, then use at least three fresh read-only design subagents with distinct constraints: minimal interface, common-caller simplicity, and flexibility within the approved scope. Supply each the same confirmed domain vocabulary, evidence, dependency constraints and expected error/data semantics. The flexibility option must not expand approved product scope.

Each returns interface/types/examples, invariants/errors, responsibility ownership, dependency strategy, what is hidden, test seams and trade-offs. Compare depth, locality, seam placement, compatibility, runtime verification and cost of change. Recommend one or a justified combination; record rejected alternatives and reasons. Future CLI, reports and HTTP callers should reuse the chosen analysis behavior without speculative adapter layers.

Done: one selected design maps every responsibility to a module/interface and every first-batch rule to a behavior example. User confirmation is required before marking the design accepted. If delegation is unavailable, retain the work and report that the alternative-design comparison is incomplete.

## D. Validate the decisions and interaction

Create a scenario table with input, expected outcome and reason tied to the confirmed rules. Include a complete day, partial week, missing targets, logged zero, missing intake, invalid date, previous week unavailable, optional fiber absent, inconsistent supplied totals, invalid/corrupt input and rejection preserving pre-existing files. Examples illustrate the approved contract; they are not claimed test results or guessed observed LLM output.

Use **tdd** to propose public test seams: analysis results, supported CLI plus temporary persistence, and eventually HTTP/UI. State what each seam catches/misses and obtain confirmation; retain the red/green plan for implementation. Existing expectation discipline applies: independent constants/worked examples, not expectations derived from the code under test.

If a concrete UX/state choice remains uncertain, apply **prototype** only to that question. Use an isolated disposable worktree or ignored scratch location with synthetic data, no new production routes/config/dependencies and no personal/live writes. This narrower scope overrides any skill instruction to fold prototype code into production or publish it. Mark it throwaway; record run instructions and observations. Browser/UI previews or a prototype do not count as actual implementation verification. If a prototype cannot run under these constraints, report the prerequisite and keep that decision proposed.

Done: rules, interfaces and key interactions survive the scenario walkthrough; unresolved contradictions are visible. No prototype, test or live run is claimed unless it occurred and evidence is inspectable.

## E. Save and review the foundation

Create only documents that have a clear purpose:

- `docs/planning/next-batch-design/README.md`: single design-package index, pinned baseline, decisions/status/provenance, unresolved/deferred items, diagrams, dependency order and next action.
- `GLOSSARY.md` (or existing configured glossary): resolved domain vocabulary only.
- `docs/adr/NNNN-*.md`: consequential architectural trade-offs that meet all of the domain-modeling ADR criteria; use existing numbering. Routine reversible choices stay in the design package.
- `docs/planning/next-batch-design/CONTRACTS.md`: approved inputs/results/errors, calculations and missing-data semantics, ownership/persistence compatibility, scenario table, diagrams, test seams and CLI/report/web interaction contract. Code sketches are illustrative, not implemented APIs.
- `docs/planning/next-batch-design/IMPLEMENTATION-QUEUE.md`: bounded session groups with original task-ID mapping, dependencies, files/interfaces affected, accepted criteria, tests/actual-run scenarios, review/documentation/delivery gates and definition of done. Keep repair Group01–18 IDs historical; give the new batch a distinct name.
- `docs/planning/next-batch-design/FIRST-IMPLEMENTATION-PROMPT.md`: fully self-contained first selected slice, linking accepted contracts/decisions and preserving the gates below. Mark it inactive until the user approves execution.

Update the authoritative roadmap and task tracker with actual design status and exact scope. Check relevant READMEs, specs and agent references; preserve historical records and distinguish proposed contracts from current implementation. Include a documentation-impact record with checked/updated/no-change reasons and link/path/command validation. Local evidence goes under `.planning/`; durable design decisions belong in project docs. Current runtime behavior must not be described as if proposed features already exist.

Obtain one fresh independent review of the complete design package under the current contributor-family policy. Supply the original brief, user answers, alternatives, scenario table, final snapshot and prior findings/responses in each new round. Request blocking ambiguities, contradictory rules, missing failure cases, speculative abstraction, scope/dependency errors and untestable acceptance criteria. Address findings and re-review substantive changes. Same-context self-review or an ineligible family does not satisfy this gate. If no eligible reviewer can run, report review incomplete.

Done: package has an inspectable CLEAR review, the user's confirmation of shared understanding required by grilling, and no blocker for the selected first implementation group. Label unresolved later choices explicitly; do not claim all future product design is permanently final. Preparing the implementation prompt does not execute it. Publishing these design documents requires the applicable explicit instruction; this design-only prompt does not create commits, push, PRs or merges.

## Required contract in every implementation handoff

Every generated implementation prompt must reference root `AGENTS.md` sections **Required for every implementation task**, **Required real-run verification**, and **Required delivery after implementation**, plus the selected Matt Pocock skills and current executor/router policy. Include:

1. Inspect/update roadmap and task tracker plus every affected document; validate links/examples; include the documentation-impact record in the same review snapshot.
2. Meaningful tests at confirmed public seams, normal quality checks, and actual supported application/CLI/UI/tool success and relevant failure runs with isolated synthetic data and persistence/preservation evidence. Record cwd, prerequisites, fixture identity, exact revision/snapshot, expected/observed output, exits and resulting state. Repeat affected proof after changes. Blocked real runs remain incomplete.
3. Fresh eligible independent review of final code/tests/docs/real-run evidence. No self-review or bypass of review-family rules.
4. After gates pass: task branch, normal-hook commit, inspect hook changes and reverify/review as needed, push, create/update one PR, register full URL with T3, return revision/check/review/docs/CI evidence and ask the user to merge. No force push, hook bypass, automatic merge, self-approval or issue mutations. Old batch-specific merge permission does not carry to the new batch.

## Start and finish

Start with orientation and the first answerable decision frontier; do not dump the entire question inventory on the user. Continue useful independent fact-finding while waiting for decisions. End with a short plain-language architecture explanation, confirmed choices, deferred choices, design-package link, independent-review status, first implementation group and its inactive prompt. If any readiness gate is missing, state the exact blocker and resume point instead of announcing an implementation-ready design.
