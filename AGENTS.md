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

## Documentation

- Product docs live in `docs/`.
- Plans, roadmaps, trackers and reviews live in `.planning/`: project-wide plans in `.planning/dev/`, branch work in `.planning/<branch-or-ticket>/`.
- The agent system and its context live in `agents/`.
