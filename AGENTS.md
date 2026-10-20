# Agent system

When a request matches a trigger below, read and follow its prompt. Resolve project paths from the repository root and pass the user's input to the prompt. Roles and workflows share [coordination guidelines](agents/context/agent-guidelines.md) and [shared context](agents/context/shared-context.md); read both before coordinating agents.

| Name | Purpose | File | Trigger phrases |
| --- | --- | --- | --- |
| cook | Turn nutrition targets into recipes and meal preparation. | [agents/roles/cook.md](agents/roles/cook.md) | recipes; shopping list; meal preparation |
| exam-manager | Track medical tests, results and appointments. | [agents/roles/exam-manager.md](agents/roles/exam-manager.md) | blood tests; examination schedule; health appointments |
| medical-trainer | Assess knee safety and current activity restrictions. | [agents/roles/medical-trainer.md](agents/roles/medical-trainer.md) | knee pain; injury safety; medical clearance |
| nutritionist | Set nutrition targets around training volume and goals. | [agents/roles/nutritionist.md](agents/roles/nutritionist.md) | calorie targets; macros; nutrition plan |
| strength-coach | Plan strength and mobility around the coach’s key sessions. | [agents/roles/strength-coach.md](agents/roles/strength-coach.md) | strength plan; mobility; gym scheduling |
| training-analyst | Analyze weekly training, wellness and recovery data. | [agents/roles/training-analyst.md](agents/roles/training-analyst.md) | weekly training report; training trends; explain fitness |
| triathlon-coach | Explain and compare the human coach’s triathlon plan. | [agents/roles/triathlon-coach.md](agents/roles/triathlon-coach.md) | explain coach plan; compare training; triathlon advice |
| health-review | Review monthly health, training and nutrition together. | [agents/workflows/health-review.md](agents/workflows/health-review.md) | monthly health review; overall health status |
| injury-check | Coordinate symptom assessment and training adjustments. | [agents/workflows/injury-check.md](agents/workflows/injury-check.md) | injury check; new pain; adjust training for symptoms |
| intervals-weekly-review | Fetch and analyze a week, then interpret the results. | [agents/workflows/intervals-weekly-review.md](agents/workflows/intervals-weekly-review.md) | intervals weekly review; fetch and review last week |
| plan-week | Coordinate the coach plan, nutrition, strength and health. | [agents/workflows/plan-week.md](agents/workflows/plan-week.md) | plan my week; integrated weekly plan |
| import-trainer-plan | Import the real coach’s weekly TrainingPeaks plan. | [agents/tools/import-trainer-plan.md](agents/tools/import-trainer-plan.md) | import trainer plan; import TrainingPeaks week |
| log-exam | Record medical results or appointments. | [agents/tools/log-exam.md](agents/tools/log-exam.md) | log exam; record test result; schedule examination |
| log-meal | Record meals and nutrition adherence. | [agents/tools/log-meal.md](agents/tools/log-meal.md) | log meal; record food intake |
| log-workout | Record a completed workout. | [agents/tools/log-workout.md](agents/tools/log-workout.md) | log workout; record completed training |

## Multi-Model Routing & Orchestration

For implementation, code review, planning, and debugging tasks, consult [.agents/skills/model-router/SKILL.md](.agents/skills/model-router/SKILL.md) and dispatch sub-tasks using [`scripts/ai/dispatch.ps1`](scripts/ai/dispatch.ps1); inside T3 Code, prefer `delegate_task` for providers T3 exposes (see the skill's "Inside T3 Code" section).
- **Default implementer**: the `implement` route in [`scripts/ai/routes.json`](scripts/ai/routes.json): Claude Sonnet 5.5 medium (Claude personal), then OpenAI Codex `gpt-6.1-sol` medium, then Antigravity Claude Sonnet 5.5 medium, then Gemini 3.8 Flash.
- **Cross-family review**: record every contributing family and select an uninvolved family. Claude-only changes use Codex; GPT-only changes use Claude Opus; mixed Claude/GPT changes use Google. Pass `-AuthorFamily`; for mixed authorship also force the uninvolved route as described in the model-router skill.
- **Dual-Audit**: only when explicitly requested via `-DualAudit`; two read-only audits from two families other than the author's, run one after the other.
- **Worker capability**: prefer T3 delegation. See the model-router skill for current CLI write/shell limits; a text response alone does not prove a complete implementation worker.
- **Verification**: offline tests and dry-run evidence are in [.planning/multi-model-router/EVIDENCE.md](.planning/multi-model-router/EVIDENCE.md).

## Documentation

- Product docs live in `docs/`.
- Plans, roadmaps, trackers and architecture reviews live in `docs/planning/`.
- Local agent scratchpads, ticket drafts and temporary logs live in `.planning/` (gitignored).
- The agent system and its context live in `agents/`.

### Required for every implementation task

Documentation maintenance is part of implementation for all future work in this repository. An authorized implementation task includes the related roadmap, tracker and documentation edits, even when its code scope is test-only.

1. Before editing, identify every project document the change could affect. Always inspect `docs/planning/HYBRID_IMPLEMENTATION_PLAN.md` and `docs/planning/TASK_TRACKER.md`, then check relevant branch plans, README files, `docs/`, agent instructions/context, command examples and setup/testing guidance. Search for affected commands, paths, formats and behavior across the repository; do not stop at the first reference.
2. Update the roadmap and task tracker to reflect the actual delivered scope, current status, remaining work and blockers. If a task has no matching roadmap entry, add a concise dated note in the appropriate existing section without inventing a new product milestone. Check all other potentially affected documents and update every stale statement caused by this change. Preserve historical records and distinguish dated history from current instructions. Leave unrelated text unchanged.
3. Check changed links, paths, commands and examples against the final implementation. Include documentation changes in the same independent review and final implementation snapshot as the code. Documentation must not claim completion before the required checks and review support it; report pending review or verification accurately.
4. Return a documentation-impact record listing documents checked, documents updated, validation evidence and reasons potentially relevant documents needed no change. A task is unfinished if affected documentation is stale or required roadmap/tracker updates are missing. If a required document cannot be updated or validated, report the limitation explicitly.

Every implementation prompt prepared for this project must carry this requirement or explicitly point to this section. Preserve the task's existing permissions for source changes, commits, publishing, GitHub mutations and personal/medical facts; documentation maintenance does not authorize those actions or invent new facts. Historical reviews and accepted ticket criteria remain historical evidence, not material to rewrite as completed work.

### Required real-run verification

Standing user instruction, 2026-10-18: every future implementation must demonstrate the changed behavior in a real run of the actual application, CLI, UI or tool, in addition to automated tests. Every implementation prompt must include this requirement or explicitly reference this section.

1. Run the actual supported entry point and exercise the changed behavior, including a representative success and the relevant rejection/failure case. Use real parser, business logic and persistence for the path being verified; a mocked test, direct helper call, help output or passing CI alone does not satisfy this gate. For documentation/tooling changes, execute the affected documented command or tool behavior against the current implementation.
2. Use isolated temporary data and a local runtime where possible. Routine local runs within the authorized task scope are authorized. For remote workflows, use an existing supported dry-run or sandbox when it exercises the changed path, state exactly what was exercised, and distinguish it from verified live writes. Live remote writes, paid actions and personal-data changes still require their existing specific authorization. If a real run needs unavailable credentials, services, permissions or human interaction, record the blocker and request only the missing prerequisite; do not substitute mocked proof or claim the behavior is verified.
3. Record the command/action, working directory, environment prerequisites without secrets, input/fixture identity, implementation revision or immutable snapshot, expected outcome, exit status, observed output and resulting persisted state or UI evidence. Check the outcome against the task's acceptance criteria, including preservation of pre-existing data where relevant. Keep inspectable logs and output evidence in the handoff directory.
4. Complete this run before independent review, commit and publication. Include its evidence and limitations in independent review, the documentation-impact record, PR test plan and final handoff. Repeat affected real-run scenarios after implementation or hook changes so the proof applies to the delivered revision. A blocked/failed real run means implementation verification is incomplete; report it rather than claiming completion.

This gate applies prospectively from this instruction; do not silently revoke earlier verified work or imply its automated tests were real-run evidence.

### Required delivery after implementation

Standing user authorization, 2026-10-18: every implementation task or approved session group must finish by committing its changes, pushing its branch, creating a pull request and asking the user to merge it, after the required checks and independent review pass. This authorizes these delivery actions without another permission question. It applies to implementation conversations; a tracking-only coordinator continues to maintain guidance and evidence without publishing implementation code.

**Standard Branching & Release Pipeline (`feature branch -> dev -> master`)**:
- **Day-to-day development (`dev`)**: All implementation tasks, feature branches, fix branches, and ticket groups must branch from and open their Pull Requests against **`dev`** as the base branch (`--base dev`). `dev` is the default integration branch for ongoing development.
- **Production release (`master`)**: `master` represents production-stable releases. Direct feature PRs to `master` are disallowed; changes graduate from `dev` to `master` via release PRs or scheduled release integrations.

1. **Branching & PR Base**: Use a task-specific branch rooted at `origin/dev` (`git checkout -b <branch-name> origin/dev`). Verify that the PR base is set to `dev` (`gh pr create --base dev ...`). Include only the task's changes and required documentation; inspect the full base-to-head diff and exclude unrelated work already in the checkout. Do not switch a shared checkout's branch under another active implementation; report a concrete branch/isolation blocker if necessary.
2. **Quality Gates & Review**: Complete required tests, real-run verification, documentation validation and fresh independent review before committing. Commit with the normal hooks enabled; never use `--no-verify`. If a hook fails, resolve failures within the authorized task scope and repeat the affected checks/review, or report the blocker. If hooks alter files, inspect those edits and repeat affected checks, real-run scenarios and independent review before pushing. Keep the reviewed snapshot tied to the final committed revision.
3. **Publication**: Push the task branch normally, then create one PR per task or approved session group targeting `dev` (`--base dev`), or update its existing PR instead of creating a duplicate. Recheck the remote if creation has an uncertain outcome. Do not force-push or include unrelated changes. Use a short Summary + Test plan description covering behavior, documentation, check/review evidence and remaining limitations.
4. **Registration**: Register the PR with T3 using its full URL immediately after creating or starting work on it, and verify it is linked before handoff when the tools are available. Report linking or publication failures honestly.
5. **Handoff**: Return the PR link, final revision, check/review results, documentation record and any known CI state, then explicitly ask the user to merge the PR into `dev`. Do not merge it, enable auto-merge or approve it on the user's behalf. PR creation is not merged delivery; keep that distinction in the roadmap, tracker and handoff.

Every implementation prompt must include this delivery flow or explicitly reference this section. Issue publication, labels/comments/closure and unrelated remote mutations still need their own authorization. Source-edit permissions remain task-specific.
