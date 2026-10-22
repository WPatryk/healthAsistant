# Nutrition Insights: roadmap implementation kickoff

**Prepared 2026-10-21.** Use this prompt in a new implementation conversation after the documentation publication PR has merged into `dev`. Preparing, publishing or reading it does not start implementation. Invoke it with **“Start NI-01 using this prompt”** to approve the first group, including its explicitly listed source, config, test and documentation changes. Later groups require their own approval.

## Goal and authority

Deliver the accepted Nutrition Insights roadmap one group at a time. Begin with NI-01: daily nutrition analysis. Follow [IMPLEMENTATION-QUEUE.md](IMPLEMENTATION-QUEUE.md) for scope, dependencies and open decisions, [CONTRACTS.md](CONTRACTS.md) for behavior, and [README.md](README.md) for accepted decisions and review history. Keep completed work distinct from open PRs and future plans.

Execution approval covers only the selected group's explicit scope. It includes the required tests, synthetic local real runs, documentation maintenance, independent review, normal-hook commit, push and PR creation. The user merges PRs. Personal-data changes, paid actions, issue mutations, release tags and additional groups keep their separate permission requirements.

## Start or resume

1. Read root `AGENTS.md`, especially **Required for every implementation task**, **Required real-run verification**, **Required delivery after implementation**, and **Multi-Model Routing & Orchestration**. Read `.agents/skills/model-router/SKILL.md` and `.agents/skills/ticket-group-executor/SKILL.md`. Before Matt Pocock skills, read this host's `C:/Users/wiecz/.local/share/mattpocock-skills/CODEX.md`. Apply the skills listed in the selected group brief. **Done:** the active rules and permitted group are identified.
2. Inspect branch, working tree, local and remote revisions, existing PRs and saved group evidence. Fetch `origin`; confirm that the published design package is present in `origin/dev` and that the publication PR is merged and its actual merge revision is an ancestor (use the merge revision for squash/rebase merges). Preserve unrelated work. Use an isolated checkout when the shared checkout is busy; T3 worktree delegation starts from a local commit and does not copy uncommitted work. **Done:** the actual base, publication prerequisite, prior work and checkout ownership are recorded.
3. Select the first unfinished group in the sequence below. Verify its dependencies are merged, its open decisions resolved and the user's approval covers it. An open PR waits for merge; a merged group is not reimplemented. If a prerequisite is missing, report exactly that prerequisite and preserve progress. Create the task-specific branch from the verified `origin/dev` before implementation, or resume the existing task branch after checking its base. **Done:** one eligible, approved group and its task branch are recorded, or a concrete blocker is recorded.
4. For NI-01, execute [FIRST-IMPLEMENTATION-PROMPT.md](FIRST-IMPLEMENTATION-PROMPT.md); this explicit invocation satisfies its inactive-prompt approval gate. For later groups, prepare a scoped group prompt from the queue and contracts, with a source-edit allowlist, acceptance cases and the three root completion requirements above. Resolve O1–O5 only with user decisions, not invented defaults. **Done:** the active brief covers exactly one approved group.

## Roadmap order

This is the default serial order. The dependency column records the actual technical gates; it does not authorize parallel work or skipping an earlier group.

| Group | Deliverable | Merged dependencies | Decisions before start |
| --- | --- | --- | --- |
| NI-01 | Daily nutrition analysis and `nutrition:analyze --date` | Published design package | None |
| NI-02 | Weekly analysis and saved weekly report | NI-01 | None |
| NI-03 | Planned versus recorded training comparison | NI-02 | O1: how comparison is shown; O5: missing values and week alignment |
| NI-04 | Terminal menu, then iteration-2 release | Menu: NI-02; release: NI-03 too | O2: progress scope; O3: release tag and GIF; tagging needs explicit permission |
| NI-05 | Local read-only API | NI-02 | None |
| NI-06 | Read-only dashboard and completed static serving | NI-05 | O4: chart library |

## Execute one group

Maintain the selected group's checklist on disk under `.planning/ni-XX/`; use the executor's resume-first protocol. Keep shared published prompts as reusable briefs. Record contributing model families, review rounds, immutable file hashes, command results, PR and merge state. At each resume, inspect the diff and first unchecked item, then verify the previous step before proceeding. Mark an implementation item complete only when its relevant tests and type checks pass; mark review and delivery items only when their own evidence exists.

1. **Implement and test.** Route workers through the current model-router `implement` route, preferring T3 delegation where supported. Write meaningful failing tests at the agreed seams, then implement the smallest change satisfying the contract. Use pinned external expectations and the repository's test discipline. Run the selected brief's required checks. **Done:** acceptance cases and applicable automated checks pass, with no scope expansion.
2. **Update documentation.** Inspect the hybrid plan, task tracker, current roadmap, relevant docs and all references to changed commands, paths, formats and behavior. Update every stale statement caused by this group. Record checked/updated documents, validation evidence and reasons unchanged documents need no edits. Keep 2.4/2.5 partial until their full scope ships; task 3.4 remains deferred. **Done:** the documentation-impact record matches the actual delivered scope.
3. **Prove the actual behavior.** Follow the selected brief's real-run scenarios, including representative success and relevant rejection/failure paths. Use synthetic isolated data, the actual supported entry point, real parser/business logic/persistence and before/after hashes where preservation matters. Record cwd, prerequisites without secrets, fixture identity, immutable snapshot, expected/observed output, exit status and resulting state. Invoke CLI entry points with the repository's `tsx` and an isolated cwd as specified in the NI-01 brief; `npm --prefix` changes cwd and is unsuitable for that proof. Missing prerequisites mean verification is incomplete. **Done:** inspectable real-run evidence proves the acceptance cases for the delivered snapshot.
4. **Review.** Get a fresh independent review from a family uninvolved in all implementation contributions, following the router ledger. Include final code, tests, docs, documentation-impact record and real-run evidence. Fix findings, repeat affected checks/runs and request a new review round with prior findings and responses. **Done:** the final snapshot is CLEAR.
5. **Publish.** On the selected task branch, inspect the full base-to-head diff, commit with normal hooks, push normally and create/update one PR targeting `dev`. If hooks alter files, inspect and repeat affected checks, real runs and review before pushing. Register the full PR URL with T3 immediately and verify the link. **Done:** an open linked PR contains only the reviewed group's changes; report CI state honestly.
6. **Hand off.** Produce the executor's plain-language HTML summary and Markdown handoff under `.planning/ni-XX/`, with evidence and limitations. Use T3 HTML preview/render when available. Return the PR, revision, checks/review, documentation record and CI state, then explicitly ask the user to merge. **Done:** the user has a reviewable result. Stop at this boundary; proceed to the next group only after merge and its explicit approval.

## Settled limits

- Imported weekly nutrition logs are the only intake source for analysis; targets come from typed nutritionist plan files. Manual monthly logs are not read.
- Fitatu stays on CSV. Automated account access and the Health Connect / Apple Health test are closed; the user deferred emailing Fitatu on 2026-10-21. CSV convenience improvements are unscheduled candidates.
- Results show nutrient status and factual observations. Energy estimates, scoring and nutrition advice are outside this roadmap's accepted contract.
- The API and dashboard are read-only and localhost-only. Preserve the deferred items and revisit triggers in the queue.

## Copyable first message

> Start NI-01 using `docs/planning/next-batch-design/ROADMAP-KICKOFF-PROMPT.md`. Execute `FIRST-IMPLEMENTATION-PROMPT.md` within its listed scope. Follow the repository's documentation, real-run, independent-review and PR delivery requirements. Hand back the NI-01 PR for me to merge; keep later groups behind their approval and merge gates.
