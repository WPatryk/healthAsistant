# Group 03: Reliable coach-workout parsing (tickets 03 and 16)

Execute this group using `ticket-group-executor`. This is an implementation request authorizing necessary production/source, test, fixture and documentation edits for local tickets 03 and 16 only, in that order. The approved grouping overrides the older one-ticket-per-context preference. Preserve each ticket's acceptance criteria and evidence. Do not start other groups or repeat completed Group 01/02 work.

## Runtime and instruction priority

The user's explicit model policy overrides the executor skill/template worker and quota-fallback defaults: implementation and independent review use **Codex GPT 6.1 Sol, medium effort, Standard tier**. Set `reasoningEffort=medium` and `serviceTier=default` explicitly. Reviews are fresh, independent Codex contexts; Fable, Claude, Gemini and self-review fallbacks are excluded. If the required model cannot run, preserve the checklist and report the blocker; do not substitute. The skill's checklist/resume, verification workflow, and ELI5 HTML summary report generation still apply.

## Resume and workspace

Start/resume with git status and diff, then read this file and locate the first unchecked item. Confirm preceding artifacts before continuing. Mark a checkbox complete only after its stated outcome is evidenced on disk. Reproduction checkboxes require an inspected expected failure; setup/documentation checkboxes require their own evidence, not an unrelated test rerun. Code changes require source type checking and the relevant targeted tests. Resume completed work instead of starting over; reopen a step if later evidence contradicts it.

Use an isolated task checkout/branch, suggested `fix/group-03-coach-workout-parsing`, based on current remote master. At preparation master is `d375d443af1aeb3466430880aec57f1fb04b4810`, including merged Group 02 PR #22 and Group 01 PRs #20/#21. Recheck before branching. Neither selected ticket has a hard dependency. Preserve the coordinator checkout's existing changes; do not switch its shared branch or reapply earlier patches. Supported T3 workspace binding must be respected; do not launch additional implementation conversations. Read local untracked planning references before changing checkout because they are not automatically copied into worktrees.

Resolve roadmap paths from the implementation base: master currently uses `docs/dev/`; the coordinator uses `.planning/dev/`. Carry all requirements in this prompt even if master lacks the coordinator's newer AGENTS guidance. Keep execution state in this prompt or an explicitly linked working copy in the isolated checkout, and return its absolute path.

## Checklist

### Phase A — Orient and establish baseline

- [x] **A.1 Read scope and trace callers.** Read current AGENTS, executor skill, common implementation contract, Area 4 and Area 6 prompts, full ticket bodies 03 and 16, and architecture findings 4.2 and 6.1. Approval is already recorded; stale draft labels do not revoke it. Trace calendar week/day verification, rest-day handling, scraper orchestration, duration parsing, workout conversion, plan persistence and downstream sync. Inspect existing sibling fixtures/tests. Record findings and relevant baseline limitations without running the full suite.
- [x] **A.2 Establish isolated workspace and real-run route.** Confirm task branch/base, existing changes and installed dependencies. Check the available browser/runtime and how the actual scraper/import entry point can run safely against a local fixture site or supported sandbox. Define real-run success/failure cases before edits. Preserve personal plans and calendar data; live scraping/writes, paid actions, credential changes and installs still need their existing specific authorization. Record missing prerequisites rather than treating mocked tests as a real run.

### Phase B — Ticket 03: Rest days versus unreadable days

- [x] **B.1 Reproduce offline.** Use page-content fixtures and sync coverage to show missing/wrong-week/unreadable content cannot safely be treated as a rest day. Include a confirmed empty day and valid sessions. Follow AGENTS expected-value capture rules: inspect actual output, check it against the intended behavior and pin independent fixtures/constants; do not bless the existing bug. Retain expected failing baseline logs.
- [x] **B.2 Implement the smallest complete fix.** Week verification and unreadable/missing day content must fail explicitly. Confirmed rest days produce no date-only placeholder workout. Preserve valid workout extraction and supported import/sync behavior; propagate failures through callers so unreadable days cannot cause calendar writes. Avoid unrelated retry, identity, note-refresh or scraper-framework work.
- [x] **B.3 Verify ticket 03.** Run source type checking and the specific affected scraper/page/sync test files. Inspect regression results proving unreadable days produce no writes and valid sessions remain supported. Save commands, exit statuses and output.

### Phase C — Ticket 16: Compound durations

- [x] **C.1 Reproduce duration loss.** Capture an hours-plus-minutes example through the real parser and consuming workout conversion before fixing it. Check its intended duration by independent arithmetic; pin that expected duration. Include existing supported clock, minutes-only and hours-only forms.
- [x] **C.2 Fix parsing at the shared seam.** Parse the complete compound form before a minutes-only fragment, update necessary callers/tests and preserve supported formats. Trace actual source paths instead of inventing another duration parser.
- [x] **C.3 Verify ticket 16 and interaction.** Run source type checking and the specific affected duration/conversion/scraper/sync tests. Prove the pinned full duration survives conversion and confirmed empty/unreadable days cannot turn into workouts. Save inspectable results.

### Phase D — Real-run verification

- [x] **D.1 Execute the actual changed workflow.** Run the supported scraper/import entry point in a real subprocess/browser workflow against isolated local fixture pages or a supported authorized sandbox, using real page reading, parsing, conversion and temporary plan persistence. Exercise valid training with compound duration, confirmed rest day, missing/unreadable day and wrong-week content. Inspect actual output and persisted plans; confirm aborted runs preserve existing plan bytes/hash and produce no remote calendar writes. Mocked page/transport methods, direct parser calls and help output alone do not satisfy this gate. A fixture harness must exercise the production workflow and real browser DOM, not substitute the extraction/orchestration under test. If this cannot be done without unavailable credentials or unapproved live actions, record the exact missing prerequisite, request only what is needed and leave verification incomplete. Do not add a new production fixture mode just to manufacture a pass without a scope justification.
- [x] **D.2 Retain proof.** Save real-run commands/actions, cwd, prerequisites without secrets, fixture identities/hashes, expected and observed outcomes, exit status, browser/output evidence, persisted state and before/after hashes in `group-03/real-run.md` and accompanying logs. Bind it to the exact implementation snapshot. Clearly distinguish local fixture execution, sandbox/dry-run coverage and any authorized live behavior.

### Phase E — Checks and documentation

- [x] **E.1 Complete focused quality gates.** Use installed tools noninteractively: ESLint fix/check and Prettier on changed files, root source type check, and explicit individual Vitest files covering changed code. Recheck relevant baseline failures separately without weakening checks. Use a test-inclusive gate only if ticket 19 has made it valid. Full-suite execution is through the normal commit hook. Repeat affected real-run cases after code changes.
- [x] **E.2 Update all affected project documentation.** Follow root AGENTS “Required for every implementation task” and “Required real-run verification”. Inspect the authoritative roadmap and task tracker plus all potentially affected README/docs, scraper/sync guides, agent instructions, branch plans and command/format examples. Update both roadmap and tracker and every stale statement caused by this group; preserve historical records and personal facts. Validate changed paths/links/examples. Record checked/updated documents, justified no-change decisions, real-run evidence and limitations in `documentation-impact.md`. Keep completion/merge status accurate.

### Phase F — Independent review and delivery

- [x] **F.1 Obtain fresh independent Codex CLEAR.** Review the complete intended base-to-head PR diff, both full ticket criteria, tests, check logs, real-run proof and documentation. Supply immutable revision/patch identity and prior findings/responses for each fresh review round. Require an explicit CLEAR verdict for each ticket and the documentation/evidence. Resolve substantive findings, rerun affected checks/real-run cases and repeat review. Missing required proof is incomplete verification, not completion.
- [ ] **F.2 Commit through normal hooks.** Commit only this group's reviewed changes, documentation and evidence with a one-sentence message. Never bypass hooks. Resolve in-scope hook failures or report blockers. If hooks change reviewed content, inspect it, repeat affected tests/real runs and obtain fresh independent review before pushing. Record the final committed revision and its reviewed-snapshot mapping.
- [ ] **F.3 Push and create/register the PR.** Standing user authorization requires a normal branch push and one PR for this group, or update its existing PR without duplication. Inspect the full PR diff for unrelated work. Use a short Summary + Test plan body with documentation and real-run/check/review evidence. Register the full PR URL with T3 immediately and verify registration before handoff. Report access/publication/linking failures. Do not force-push, merge, approve, enable auto-merge or mutate issues/labels/comments.
- [ ] **F.4 Generate ELI5 HTML Summary Report.** Generate `.planning/feature-hybrid-iteration-1/group-03/summary.html` using the template at `.planning/templates/SUMMARY-TEMPLATE.html` (or `.agents/skills/ticket-group-executor/resources/summary-template.html`). Follow `$eli5` principles: plain non-jargon language, user story, before vs. after comparison, 3-step visual workflow strip, and test verification highlights. Verify layout using `html_preview` and render inline via `html_render`.
- [ ] **F.5 Return handoff and ask for merge.** Write separate 03/16 return records and a group summary with actual issue mapping if known, implementation conversation, workspace/checklist location, base/head branches, final revision, acceptance evidence, commands/logs, real-run proof, documentation record, independent review reference/revision/verdict, PR URL, delivery/linking result, known CI state, limitations and integration availability. Link prominently to `summary.html` in `SUMMARY.md`. Preserve pending-merge status in documentation. Leave master dashboard reconciliation to the coordinator. End with the PR link and explicitly ask the user to merge it.

## Technical reference

- Reference checkout: `D:/workspace/health-assistant/healthAsistant`.
- Executor: `.agents/skills/ticket-group-executor/SKILL.md` (apply the explicit model overrides above).
- Common contract: `.planning/feature-hybrid-iteration-1/ticket-drafts/IMPLEMENTATION.md`.
- Area prompts: `.planning/feature-hybrid-iteration-1/ticket-drafts/prompts/area-04.md` and `area-06.md`.
- Ticket 03: `.planning/feature-hybrid-iteration-1/ticket-drafts/tickets/03-distinguish-rest-days-from-unreadable-calendar-days.md`.
- Ticket 16: `.planning/feature-hybrid-iteration-1/ticket-drafts/tickets/16-keep-hours-in-compound-workout-durations.md`.
- Findings: `.planning/feature-hybrid-iteration-1/architecture-review.md`, 4.2 and 6.1; preserve the completed historical review/migration gates.
- Report template: `.planning/templates/SUMMARY-TEMPLATE.html`.
- Starting code: `src/scrapers/pages/CalendarPage.ts`, `src/scrapers/trainingpeaks-scraper.ts`, duration utilities discovered from their imports, and `src/intervals/sync/` callers.
- Existing tests: `tests/unit/scrapers/pages/calendar-page.test.ts`, `tests/unit/scrapers/trainingpeaks-scraper.test.ts`, duration utility tests and sync regressions; inspect actual paths before selecting files.
- Handoffs/logs: `.planning/feature-hybrid-iteration-1/group-03/` in the implementation checkout.
- Repository: `https://github.com/WPatryk/healthAsistant`. Saved CLI account: `WPatryk`; use process-scoped authentication, leave global account unchanged and never print credentials.
- Targeted commands: `npx --no-install tsc --noEmit`, `npx --no-install vitest run <specific-files>`, ESLint/Prettier for changed files.
- Runtime: provider `codex`, model `gpt-6.1-sol`, `reasoningEffort=medium`, `serviceTier=default`.









