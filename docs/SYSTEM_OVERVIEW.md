# Health Assistant System Overview

This pill provides a quick (5-min) overview of all available interactions.

## 🤖 AI Agents & Commands

Interact with these agents using slash commands in your AI interface.

| Command                 | Agent Name       | Role & Expertise                                                                   |
| :---------------------- | :--------------- | :--------------------------------------------------------------------------------- |
| **`/medical-trainer`**  | Medical Trainer  | **Tier 1 (Highest Authority)**. Managing injuries (ACL), restrictions, and safety. |
| **`/triathlon-coach`**  | Triathlon Coach  | **Tier 2**. Weekly planning, training analysis, and explaining workouts.           |
| **`/strength-coach`**   | Strength Coach   | **Tier 2**. Resistance training, mobility work, and injury prevention exercises.   |
| **`/nutritionist`**     | Nutritionist     | **Tier 2**. Meal planning based on training volume, macro targets.                 |
| **`/training-analyst`** | Training Analyst | **Tier 2**. Analyze past performance data and trends.                              |
| **`/cook`**             | Cook             | **Tier 3**. Recipes and practical meal prep advice.                                |
| **`/exam-manager`**     | Exam Manager     | **Tier 3**. Organizing medical records and blood test results.                     |

## 🛠️ Tools & Workflows

Use these commands to perform specific actions or coordinate multiple agents.

| Command                    | Type     | Description                                                                                      |
| :------------------------- | :------- | :----------------------------------------------------------------------------------------------- |
| **`/plan-week`**           | Workflow | **Weekly Ritual**. Coordinates Coach, Nutritionist, and Strength Coach to build the week's plan. |
| **`/injury-check`**        | Workflow | **Safety**. Assess symptoms, update restrictions, and adjust all plans immediately.              |
| **`/health-review`**       | Workflow | **Monthly**. Comprehensive review of health, training, and recovery.                             |
| **`/import-trainer-plan`** | Tool     | Import real coach's plan from TrainingPeaks (via JSON or copy-paste).                            |
| **`/log-workout`**         | Tool     | Quick logger for completed training sessions.                                                    |
| **`/log-meal`**            | Tool     | Log daily nutrition intake.                                                                      |
| **`/log-exam`**            | Tool     | Record new medical test results.                                                                 |

## 💻 Developer Scripts (NPM)

Run these in your terminal to manage data and the system.

| Script                   | Command                     | Purpose                          | Example Usage                                  |
| :----------------------- | :-------------------------- | :------------------------------- | :--------------------------------------------- |
| **Scrape TrainingPeaks** | `npm run scrape`            | Downloads upcoming workouts      | `npm run scrape 2025-12-22`                    |
| **Fetch Intervals.icu**  | `npm run intervals:fetch`   | Downloads completed workout data | `npm run intervals:fetch -- --date 2025-11-18` |
| **Analyze Data**         | `npm run intervals:analyze` | Generates weekly analysis        | `npm run intervals:analyze -- --week last`     |
| **Import & Sync**        | `npm run tp:import-and-sync`| Scrape TP + sync to intervals    | `npm run tp:import-and-sync -- --week current` |
| **Import Fitatu**        | `npm run fitatu:import`     | Import Fitatu CSV nutrition data | `npm run fitatu:import -- --file export.csv`   |
| **Test System**          | `npm test`                  | Run functionality tests (Vitest) | `npm test`                                     |
| **Lint & Format**        | `npm run lint` / `format`   | Ensure code quality              | `npm run lint`                                 |

## 📁 Key Data Locations

All data is stored locally in the `data/` directory.

- **Training Plans**: `data/training/plans/`
- **Health/Medical**: `data/health/`
- **Nutrition Plans**: `data/nutrition/plans/`
- **Nutrition Logs**: `data/nutrition/logs/` (Fitatu imports)
- **Agent Memory**: `data/shared/agent-memory.json` (Long-term memory)

## 📚 Documentation & Setup

- **Quick Start**: [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md)
- **Agent Details**: [docs/CLAUDE.md](docs/CLAUDE.md)
- **Full Documentation**: [docs/README.md](docs/README.md)
