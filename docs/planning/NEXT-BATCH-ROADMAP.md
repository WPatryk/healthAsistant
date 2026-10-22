# Current roadmap and next queue

**Reconciled:** 2026-10-20. **Updated:** 2026-10-21 by the design session.

**Next action (2026-10-22):** NI-03 (training comparison), once the user explicitly approves it and decisions O1 and O5 are made. NI-03 to NI-06 are unapproved and not started. NI-02 (weekly analysis and saved report) is done: [PR #47](https://github.com/WPatryk/healthAsistant/pull/47) merged into `dev` on 2026-10-22 (merge commit `10258ed`). NI-01 (daily nutrition analysis) is done: [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) merged into `dev` on 2026-10-22 (merge commit `8d95bc5`).

**Previous next action (2026-10-21, done: PR #44 merged on 2026-10-22):** publish the documentation and [roadmap kickoff prompt](next-batch-design/ROADMAP-KICKOFF-PROMPT.md), as authorized by the user on 2026-10-21. After the docs PR merges into `dev`, invoke the kickoff in a new implementation conversation to approve NI-01. Later groups keep their separate approval and merge gates. Research track R1 (Fitatu integration) is closed. The CSV export stays, with no automated access (D34–D36). The independent review is **CLEAR**. Codex gpt-6.1-sol ran four rounds on 2026-10-21. The last one, round 4, also covered the D31–D33 changes (manual logs dropped, research track R1 added, targets kept with the nutritionist plan). As of 2026-10-21, A1–A4, A6 and A7 are confirmed and A5 is withdrawn.

The design session ran from 2026-10-20 to 2026-10-21 and produced decisions D1–D30, which the user confirmed. Independent review is CLEAR. As of 2026-10-21, no implementation had started.

## Delivered and remaining

| Scope | Current state | What that means |
| --- | --- | --- |
| Architecture repair batch | **All 18 groups / 25 tickets merged** | No repair implementation group remains. Saved evidence/review closure is tracked separately. |
| Product iteration 1 | **Complete: 10/10 tracker tasks** | Foundation, logging, Fitatu import and test foundation exist; subsequent repair groups strengthened them. |
| Product iteration 2 | **In progress: 2/10 tracker tasks done** | NI-01 ([PR #45](https://github.com/WPatryk/healthAsistant/pull/45), merged 2026-10-22) delivered 2.1 and NI-02 ([PR #47](https://github.com/WPatryk/healthAsistant/pull/47), merged 2026-10-22) delivered 2.2; both also delivered their parts of 2.4 and 2.5, which stay partial. Training comparison and the terminal menu remain. |
| Product iteration 3 | **Implementation not started: 0/10 tracker tasks** | Local application API and web dashboard remain. The HTML project-progress dashboard is a tracking artifact. |

These counts describe separate scopes. The 25 repair tickets are not the 30 product tasks. The 18 remaining product tasks vary in size; they are not 18 guaranteed implementation sessions. Historical January durations, test counts and unchecked iteration-1 plan templates are not current forecasts or evidence of missing features.

## Queue

| Order | Outcome | Roadmap mapping | Start condition |
| --- | --- | --- | --- |
| Done | Publish the docs and kickoff prompt | Preparation for iteration 2 and the iteration-3 contract; not a new product milestone | PR #44 merged into `dev` on 2026-10-22 |
| Done — 1 (NI-01) | Daily nutrition analysis plus `nutrition:analyze --date` | 2.1, part of 2.4 and 2.5 | Approved 2026-10-22; review CLEAR; **merged** via [PR #45](https://github.com/WPatryk/healthAsistant/pull/45) on 2026-10-22 |
| Done — 2 (NI-02) | Weekly analysis plus a saved weekly report (`nutrition:analyze --week`, `--no-save`) | 2.2, part of 2.4 and 2.5 | Approved 2026-10-22; review CLEAR; **merged** via [PR #47](https://github.com/WPatryk/healthAsistant/pull/47) on 2026-10-22 |
| **Next** — 3 (NI-03) | Training comparison: planned against recorded training, with no energy estimates | 2.3, the rest of 2.4 and 2.5 | NI-02 merged (met 2026-10-22); needs the user's explicit approval; decisions O1 (how the comparison is shown) and O5 (missing values and alignment) |
| 4 (NI-04) | Terminal menu and iteration-2 release | 2.6–2.10 | Menu: NI-02 merged. Release (2.10): NI-03 also merged. Decisions O2 and O3 |
| 5 (NI-05, NI-06) | Local read-only API, then the dashboard | 3.1–3.3 and 3.5, then 3.6–3.10. Task 3.4 is **deferred** (ADR 0004) | NI-02 merged, then NI-05 merged; decision O4 |

Scope, gates and deferrals for each group are in the [implementation queue](next-batch-design/IMPLEMENTATION-QUEUE.md). Research track **R1** (Fitatu integration, including unofficial MCP servers) closed on 2026-10-21. The CSV export stays, because the Terms appear to prohibit automated access ([R1](next-batch-design/R1-FITATU-INTEGRATION.md)).

Task 3.4 (imports, sync and jobs triggered from the web) stays in the roadmap but is **deferred**. On 2026-10-20 the user decided to ship read-only, localhost-only views first (D5, ADR 0004). Task 3.4 will be revisited once the read-only dashboard is in use and the user wants to start imports from the browser.

Each feature ships with its tests. Partial work on 2.4 or 2.5 does not complete either task. This document does not approve or start any group.

## Decisions settled by the design session (2026-10-21)

The settled decisions are recorded in the [design package](next-batch-design/README.md): the decision log, scenarios, test seams, assumptions A1–A7 and deferrals. Contracts are in [CONTRACTS.md](next-batch-design/CONTRACTS.md), the vocabulary in [GLOSSARY.md](../../GLOSSARY.md), and the trade-offs in [docs/adr/](../adr/). The original brief is kept below for history:

- The useful daily/weekly outputs and first bounded implementation slice.
- Typed target input, provenance/effective dates, validation and absence behavior without inventing personal targets.
- Scoring/flag formulas or an explicitly approved alternative; units, ratio denominator, rounding and zero cases.
- Logged versus missing days, coverage, weekly denominators, previous history, optional fiber and contradictory totals.
- Training/intake alignment, actual versus planned load, expenditure estimates, limitations and no double-counting of manual/imported intake.
- Small analysis interfaces, ownership of raw versus derived data, versioning/persistence/errors and compatible CLI/report/HTTP callers.
- Terminal interaction and the minimum web contract; read-only versus actions/jobs, privacy/local access and relevant write protections.
- Agreed public test seams, independent worked examples, actual-run scenarios, documentation/review/delivery gates and the next session queue.

Use Matt Pocock **grilling**, **domain-modeling**, **codebase-design**, **writing-for-agents** and **tdd** for the roles specified in the kickoff. Use **research** and **prototype** only when a decision needs factual or interaction evidence. The design session must save decisions and their user provenance, alternatives, explicit deferrals and a fresh review. It must not label a recommendation accepted or implemented.

## Readiness and delivery

The design package was created on 2026-10-21 and is indexed at [next-batch-design/README.md](next-batch-design/README.md). Independent review was CLEAR on 2026-10-21 (round 2). PR #43 has reached `origin/dev`. Under the AGENTS.md "feature branch → dev → master" pipeline it adds, implementation groups branch from `origin/dev` and open their PRs against `dev`.

First implementation is ready only when no blocking decision for its selected scope remains, the user confirms shared understanding and a fresh eligible independent review clears the final package. Later choices may be deferred with a reason and revisit trigger. Root AGENTS documentation, actual real-run verification and normal-hook commit/push/registered-PR/user-merge-request requirements remain in every implementation prompt. Old batch-specific automatic merge authority does not extend to the next batch.

## Closure queue and historical backlog

Saved tracking records retain evidence/review gaps for Groups 04–06, 13 and 16–18. Recover evidence and eligible reviews in the implementation contexts; do not repeat merged work solely because records are missing. An actual unresolved correctness finding would take priority over feature work. This roadmap makes no new claim that missing hook records prove a failed or bypassed hook.

The historical [PROJECT_ROADMAP.md section 6](PROJECT_ROADMAP.md#6-future-priorities-backlog) preserves later integrations, scheduling, mobile, classification, prediction and collaboration ideas. Those proposals are outside the active queue and their individual delivery status was not exhaustively audited. Dashboard/API proposals overlap the hybrid roadmap and are not counted twice.

## Evidence and branches

Authoritative product task definitions remain in [HYBRID_IMPLEMENTATION_PLAN.md](HYBRID_IMPLEMENTATION_PLAN.md), current counts in [TASK_TRACKER.md](TASK_TRACKER.md), and existing output contracts in [TECHNICAL_SPECS.md](TECHNICAL_SPECS.md). This document reconciles their current state and queues the design prerequisite; it does not erase historical notes or revise accepted task criteria.

Read-only GitHub check: master `bd74c5edd11b6d08125749e80f7a0007d9e795c0`; dev `a12f9348d7f0ce3947b04c7f825b7faa1e9445c6`; no open PRs. Local ancestry check confirms master is contained in the current dev checkout. Earlier warnings that dev lacks the repair batch are superseded. Recheck the actual base at kickoff and preserve other work.

No application/tests were run for this reconciliation; source/test/config remain unchanged. Preparation and dashboard validation are documented in [NEXT-BATCH-PREPARATION-IMPACT.md](NEXT-BATCH-PREPARATION-IMPACT.md).
