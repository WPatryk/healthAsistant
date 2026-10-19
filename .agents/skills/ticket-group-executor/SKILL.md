---
name: ticket-group-executor
description: Executes multi-ticket implementation groups sequentially with resume-first orientation, quota-resilient model fallback, real-run subprocess verification, rigid checklist state tracking, and human-digestible ELI5 HTML summary reports. Use whenever asked to implement, resume, or review ticket groups (e.g., GROUP-XX-PROMPT.md).
---

# Ticket Group Executor

This skill provides an agent execution protocol designed for multi-ticket development batches. It enforces Matt Pocock's agent-prompting patterns: **Checklist as State Machine**, **Resume-First Orientation**, **High Signal-to-Noise**, **Strict Verification Gates**, and **Human-Digestible ELI5 Reporting**.

---

## 1. Core Operating Principles

### A. The Checklist is the State Machine
- The active ticket group markdown file (e.g., `GROUP-02-PROMPT.md`) is the **single source of truth** for execution state.
- **Never hold state exclusively in context or working memory.**
- Work strictly **one checkbox (`- [ ]`) at a time**.
- Only flip `- [ ]` to `- [x]` on disk **after** verifying code changes with type checking and tests.

### B. Resume-First Protocol (Universal Handover)
Whenever starting a turn, resuming after context compaction, or taking over from another model:
1. Run `git status` and `git diff` to inspect current working tree state.
2. Read the ticket group prompt file to locate the **first unchecked item (`- [ ]`)**.
3. Quickly verify the previous step's outputs/tests before starting the pending item.
4. **Never rewrite, redo, or discard work already marked `[x]`** unless a direct contradiction is discovered.

### C. Standard Model Roles & Quota Resilience
To protect quotas while maintaining maximum engineering rigor, adhere to the standard pairing (routing details: [model-router](../model-router/SKILL.md)):
- **Implementation Worker**: Claude Sonnet 5.5 medium (`claudeAgent_claude_personal` via T3) or GPT-6.1-sol medium (`codex` via T3).
  - *Note*: Heavy frontier models like `gpt-6-astra` are excluded from routine implementation to prevent quota exhaustion and speculative refactors.
- **Independent Reviewer**: select a family uninvolved in all implementation contributions. Mixed Anthropic/OpenAI work requires Google review; see the model-router skill for forced-route selection and current CLI worker capability limits. Prefer T3 delegation for full workers.
  - Claude-implemented work -> `codex:gpt-6.1-sol` (`reasoningEffort=medium`, `serviceTier=default`).
  - GPT-implemented work -> Claude Opus 5.5.
  - Adversarial gatekeeper invoked strictly at Phase F to inspect uncommitted diffs, tests, and real-run logs.
- **Quota Fallback** (in order; do not stall or abort):
  1. Same tier, other subscription (Claude personal <-> Codex), keeping the reviewer in a different family from the implementer.
  2. Antigravity Claude via `scripts/ai/dispatch.ps1` (T3 cannot list Antigravity Claude models).
  3. Gemini 3.8 Flash via the T3 `antigravity` provider.
  - Gemini 4 Argon only as a reserve.
- **Batch Ledger**: record every contributing implementer family (`anthropic`, `openai` or `google`), including partial repairs before quota fallback, for each ticket so the reviewer choice can be checked.

### D. Strict Verification Gates (Red-Green-Verify)
- **Offline / Non-interactive**: Always run commands non-interactively using `--no-install` (e.g., `npx --no-install vitest run <file>`, `npx --no-install tsc --noEmit`).
- **Targeted Test Execution**: Run only the specific test files covering the changed code during intermediate steps. Do not invoke full-suite test runs until final quality gates or pre-commit hooks.
- **Expected-Value Capture**: Write tests that pin expected outputs *before* modifying production code. Ensure tests fail on baseline and pass after minimal fixes.

### E. Real-Run Subprocess Proof (Mandatory for CLI/Persistence changes)
Unit test mocks can pass while real runtime integration fails. Before finalizing documentation or code review:
1. Execute the actual CLI/entry point in a real child subprocess (`tsx` or compiled JS) inside an **isolated temporary directory**.
2. Never mock file system persistence or argument parsing in real-run verification.
3. Test both success paths and failure modes (e.g., malformed input, missing headers, empty selections).
4. For rejection/aborted scenarios, compare file byte hashes before and after to prove existing data is preserved byte-for-byte.
5. Save commands, inputs, outputs, and diff hashes in `<group-dir>/real-run.md`.

### F. Human-Digestible ELI5 HTML Summary Report (Mandatory Completion Deliverable)
Code changes and commit diffs describe *how* a system changed, but stakeholders and teammates need to understand *what value was delivered and why it matters*. Every completed ticket group must produce an **ELI5 ("Explain Like I'm 5") HTML Summary Report** (`summary.html`):
1. **Simplified Technical English (Zero Unexplained Jargon)**:
   - Apply the `$eli5` skill philosophy: plain language, real-world analogies, and zero gatekeeping buzzwords.
   - Never use unexplained technical acronyms or compiler/framework internal terms (e.g., instead of "idempotent cache mutation", say "smart update that only changes what's needed without touching your saved files").
2. **User Story & Real-World Value**:
   - Ground the work in an explicit user story: *"As an athlete / user, I want [feature], so that [benefit]."*
   - Clearly articulate the "Before vs. After": what painful problem or risk existed before, and how the user's day-to-day experience is improved now.
3. **Visual & Intuitive Structure**:
   - Use visual elements: high-contrast Before/After comparison cards, a 3-step visual workflow strip, color-coded status badges, and key metric tiles (e.g., "131 Tests Passing", "0 Broken Data").
4. **Self-Contained & Accessible**:
   - Generated from `resources/summary-template.html` and saved to `.planning/.../group-<ID>/summary.html`.
   - All styling inlined (zero external fonts/CDNs), responsive layout, and built-in light/dark mode toggle.
5. **Interactive Presentation**:
   - In environments supporting native preview (such as T3 Code), inspect via `html_preview` and render via `html_render` so the user can interactively view the report directly above the turn reply.

---

## 2. Standard Ticket Group Lifecycle

```
[Phase A: Setup & Baseline]
        │
        ▼
[Phase B: Ticket 1 (Test -> Fix -> Verify)]   <-- Worker: implementation worker (section C)
        │
        ▼
[Phase C: Ticket 2 (Test -> Fix -> Verify)]   <-- Worker: implementation worker (section C)
        │
        ▼
[Phase D: Real-Run Subprocess Verification (Temp Dir)]
        │
        ▼
[Phase E: Quality Gates (Lint + Types) & Docs Impact]
        │
        ▼
[Phase F: Independent Review -> Commit -> PR]        <-- Reviewer: cross-family reviewer (section C)
        │
        ▼
[Phase G: ELI5 HTML Summary Report & Handoff]        <-- Worker: implementation worker (section C) / $eli5
```

---

## 3. How to Execute a Ticket Group

When given a prompt such as:
> *"Execute Group 02 using `ticket-group-executor`: `.planning/.../GROUP-02-PROMPT.md`"*

Follow this procedure:

1. **Orientation**:
   - Read the target group prompt file.
   - Run `git status` to see if a feature branch or worktree is already established.
   - If not, create the isolated branch specified in Phase A.

2. **Step Execution**:
   - Read the details of the active checkbox item.
   - Perform the minimal required file read/edit or command execution.
   - Validate with `tsc --noEmit` and targeted tests.
   - Update the markdown file on disk to mark `- [x]`.

3. **Subprocess Verification**:
   - Follow Phase D instructions in the prompt. Run the real CLI in an isolated temp folder, logging commands and verifying output integrity.

4. **Review & PR**:
   - Check uncommitted diff (`git diff`).
   - Delegate code review to the cross-family reviewer from section C, supplying diff, ticket specs, and real-run logs. Address substantive findings until CLEAR.
   - Commit cleanly using repository commit hooks (do not bypass hooks).
   - Push and open a PR with Summary + Test Plan.
   - Register PR URL using the environment's PR linking tool (e.g. `link_pull_request`).

5. **ELI5 HTML Summary Report & Final Handoff**:
   - Generate `<group-dir>/summary.html` using `resources/summary-template.html` and following the ELI5 principles.
   - Populate the report with:
     - The User Story and practical real-world impact.
     - Side-by-side Before vs. After comparison cards.
     - A 3-step visual overview of what changed in plain English.
     - Test verification highlights and safety guarantees.
     - Collapsible technical appendix (PR link, branch, commit hash, files modified).
   - In T3 Code, check the page with `html_preview` and publish it using `html_render`.
   - Update the markdown handoff (`SUMMARY.md`) to prominently link to `summary.html`.

---

## 4. Scaffolding New Groups

To generate a new group prompt file and prepare its report templates, use the templates located in:
- Group prompt template: `resources/group-template.md` (or `.planning/templates/GROUP-TEMPLATE.md`)
- ELI5 summary report template: `resources/summary-template.html`

---

## 5. ELI5 HTML Summary Report Guidelines

When authoring the HTML summary report, follow these plain-language translation rules:

| Avoid Developer Jargon | Use Plain ELI5 English |
| :--- | :--- |
| "Idempotent mutation operation" | "Safe update: running it twice won't duplicate or mess up your data" |
| "SHA-256 byte-for-byte hash parity" | "Exact match: guaranteed not a single letter was altered" |
| "Subprocess boundary execution" | "Real-world test run outside the sandbox" |
| "Heuristic payload reconciliation" | "Smart matching: connects the right workout to the right day" |
| "Regression prevention assertions" | "Safety net tests to make sure old features keep working" |

### Checklist for the ELI5 Summary Report:
- [ ] **Can a non-programmer understand it?** Could an athlete or coach read the summary and immediately grasp what improved?
- [ ] **Is the user story front and center?** Does it clearly say *"As a user, I want..."* and explain the daily benefit?
- [ ] **Are Before and After contrasted?** Does it clearly show the headache that existed before and how it is resolved now?
- [ ] **Is it visually engaging?** Does it use tiles, cards, and badges rather than dense paragraphs?
- [ ] **Is it self-contained?** Does it render cleanly in any browser without needing external fonts or internet access?
- [ ] **Is it rendered in T3 Code?** Has `html_render` been called so the user sees it in the app?
