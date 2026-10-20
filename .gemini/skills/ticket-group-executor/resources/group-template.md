# Group {{GROUP_ID}}: {{GROUP_TITLE}} (Tickets: {{TICKET_IDS}})

## 0. Resumption & Handover Protocol
> **For Any Agent / Fresh Model Resuming This Task:**
> 1. Run `git status` and `git diff` to assess current disk state.
> 2. Read the **Checklist** below: locate the **first unchecked (`- [ ]`) item**.
> 3. Verify the previous step's tests/artifacts before executing the next item.
> 4. Do **not** restart, rewrite, or re-verify completed (`- [x]`) items.

---

## 1. Execution Guardrails & Scope
- **Authorized Scope**: Tickets `{{TICKET_IDS}}` ONLY, executed strictly in order: `{{TICKET_SEQUENCE}}`.
- **Strictly Excluded**: `{{EXCLUDED_SCOPE_OR_TICKETS}}`.
- **Model Roles & Quota Resilience**:
  - *Implementation Worker*: `antigravity:gemini-3.8-flash-high` (high speed, large context, saves Codex quota).
  - *Independent Reviewer*: `codex:gpt-6.1-sol` (medium reasoning, standard tier).
  - *Quota Fallback*: If Codex quota is exhausted, delegate review to `antigravity:gemini-4-argon-high` or continue with the active thread model. Do not stall.
  - *Prohibited*: Do not use `gpt-6-astra` for routine worker edits to prevent quota drain.
- **Git & Workspaces**:
  - Base branch: Remote `origin/dev` (All ongoing development features and fixes target `dev` before release to `master`).
  - Target branch: `feat/group-{{GROUP_ID}}-{{SLUG}}` in an isolated task branch or worktree.
  - Previous group status: `{{PREVIOUS_GROUP_STATUS}}`.
  - Roadmap path resolution: Update the authoritative files in the implementation base (`docs/planning/`).

---

## 2. Implementation Checklist (State Machine)

### Phase A: Setup & Baseline Inspection
- [ ] **A.1 Inspect References & Baseline**
  - Read:
    - Common contract: `.planning/feature-hybrid-iteration-1/ticket-drafts/IMPLEMENTATION.md`
    - Ticket specs: `{{TICKET_SPEC_PATHS}}`
    - Relevant architecture review findings: `{{ARCHITECTURE_FINDINGS}}`
  - Trace code paths: `{{PRIMARY_SOURCE_PATHS}}`.
- [ ] **A.2 Create Isolated Branch**
  - Verify clean state off current `origin/dev`.
  - Create feature branch `feat/group-{{GROUP_ID}}-{{SLUG}}`.

---

<!-- REPEAT THIS PHASE BLOCK FOR EACH TICKET IN THE GROUP -->
### Phase B: Implement Ticket {{TICKET_A_ID}} — {{TICKET_A_TITLE}}
- [ ] **B.1 Write Offline Reproduction / Unit Tests**
  - Pin expected inputs, edge cases, and failure modes *before* writing production code.
  - Required test cases: `{{TICKET_A_KEY_TEST_CASES}}`.
  - Ensure tests fail on baseline and pass only with the fix.
- [ ] **B.2 Implement Minimal Fix for Ticket {{TICKET_A_ID}}**
  - Implement the smallest coherent change in `{{TICKET_A_TARGET_FILES}}`.
  - Avoid opportunistic refactoring of adjacent code.
- [ ] **B.3 Verify Ticket {{TICKET_A_ID}}**
  - Run: `npx --no-install vitest run {{TICKET_A_TEST_FILES}}`
  - Run: `npx --no-install tsc --noEmit`

---

### Phase C: Implement Ticket {{TICKET_B_ID}} — {{TICKET_B_TITLE}}
- [ ] **C.1 Write Offline Reproduction / Unit Tests**
  - Required test cases: `{{TICKET_B_KEY_TEST_CASES}}`.
  - Verify interactions between Ticket {{TICKET_A_ID}} and Ticket {{TICKET_B_ID}}.
- [ ] **C.2 Implement Minimal Fix for Ticket {{TICKET_B_ID}}**
  - Target files: `{{TICKET_B_TARGET_FILES}}`.
- [ ] **C.3 Verify Ticket {{TICKET_B_ID}}**
  - Run: `npx --no-install vitest run {{TICKET_B_TEST_FILES}}`
  - Run: `npx --no-install tsc --noEmit`

---

### Phase D: Real-Run Subprocess Verification
- [ ] **D.1 Execute Real CLI / End-to-End Subprocess in Temp Directory**
  - Run the real entry point in an isolated temp environment (NO test mocks for persistence/CLI).
  - Scenarios to exercise:
    1. `{{REAL_RUN_SCENARIO_1}}`
    2. `{{REAL_RUN_SCENARIO_2}}`
    3. `{{REAL_RUN_SCENARIO_3}}`
  - Verify exit codes, stderr/stdout diagnostics, and persisted output (hash comparisons where applicable).
- [ ] **D.2 Write Real-Run Evidence Log**
  - Save commands, inputs, outputs, and diff hashes to `.planning/feature-hybrid-iteration-1/group-{{GROUP_ID}}/real-run.md`.

---

### Phase E: Quality Gates & Documentation
- [ ] **E.1 Lint & Format Gates**
  - Run: `npx --no-install eslint <changed-files>`
  - Run: `npx --no-install prettier --check <changed-files>`
  - Run: `npx --no-install tsc --noEmit`
- [ ] **E.2 Update Documentation**
  - Update roadmap and tracker (`docs/planning/HYBRID_IMPLEMENTATION_PLAN.md` and `docs/planning/TASK_TRACKER.md`).
  - Prepare documentation-impact record: list documents checked, changes made, and justified no-changes.

---

### Phase F: Review, Commit, ELI5 Summary & PR
- [ ] **F.1 Independent Code Review**
  - Delegate review of the uncommitted diff, tests, real-run log, and doc impact.
  - Reviewer target: Preferred `codex:gpt-6.1-sol` (medium effort) -> Fallback `antigravity:gemini-4-argon-high`.
  - Address substantive findings until verdict is **CLEAR**.
- [ ] **F.2 Commit via Normal Hooks**
  - Single commit with a concise one-sentence message. Never bypass commit hooks (`--no-verify`).
- [ ] **F.3 Push Branch & Open PR against dev**
  - Push branch `feat/group-{{GROUP_ID}}-{{SLUG}}`.
  - Open 1 PR targeting `dev` (`gh pr create --base dev ...`) with short Summary + Test plan body.
  - Register PR immediately with T3 via `link_pull_request`.
- [ ] **F.4 Generate ELI5 HTML Summary Report**
  - Create self-contained, jargon-free HTML summary at `.planning/feature-hybrid-iteration-1/group-{{GROUP_ID}}/summary.html` using the template `resources/summary-template.html` and following `$eli5` skill standards.
  - Cover the user story ("As a user, I want... so that..."), plain English before vs. after comparison, 3-step visual walkthrough with real-world analogies, and verification proof.
  - In T3 Code environments, validate and display using `html_preview` / `html_render` visual tools.
- [ ] **F.5 Write Final Markdown Handoff**
  - Save completion summary (`SUMMARY.md`) and per-ticket handoffs in `.planning/feature-hybrid-iteration-1/group-{{GROUP_ID}}/`.
  - Link directly to `summary.html` in `SUMMARY.md`.
