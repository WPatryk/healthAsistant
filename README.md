# Health Assistant

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Code Style: Prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)](https://prettier.io/)
[![Linter: ESLint](https://img.shields.io/badge/linter-ESLint-4B32C3.svg)](https://eslint.org/)

> Comprehensive health management system with AI agents for triathlon training, nutrition, and injury recovery

## Quick Start

This project combines AI agents with TypeScript code to provide integrated health management.

### For Users

- See **[docs/GETTING-STARTED.md](docs/GETTING-STARTED.md)** for user guide
- See **[docs/CLAUDE.md](docs/CLAUDE.md)** for AI agent system documentation

### For Developers

```bash
# Install dependencies
npm install

# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Build TypeScript
npm run build

# Type checking (source plus test contracts; no files emitted)
npm run type-check

# Individual checks
npm run type-check:source
npm run type-check:tests

# Lint code
npm run lint

# Format code
npm run format
```

The normal pre-commit hook runs staged lint/format, both type checks, then the
test suite. The test check reuses the strict, no-emit configuration in
`tsconfig.eslint.json`, including every TypeScript file under `src/` and
`tests/`. Production builds still use `tsconfig.json` and emit source files
only to `dist/`.

## Project Structure

```
health-assistant/
├── agents/         # AI agent system (agents, workflows, tools)
├── src/            # TypeScript source code
├── tests/          # All test files
├── config/         # Configuration & templates
├── data/           # User health data (local-first)
├── docs/           # Complete documentation
└── scripts/        # Shell scripts
```

## Key Features

- **7 AI Agents**: Medical trainer, triathlon coach, strength coach, nutritionist, cook, exam manager, training analyst
- **Multi-Agent Workflows**: Coordinated planning across health domains
- **Intervals.icu Integration**: Automated training data analysis and workout sync
- **TrainingPeaks Sync**: Full-featured sync with 4 enhancements beyond MVP
  - ✅ Granular tagging system (tp-sync, tt-coach-plan, activity types)
  - ✅ Auto-update mode for automated workflows
  - ✅ Smart workout name extraction
  - ✅ Type comparison in conflict detection
- **TrainingPeaks Scraper**: Import real coach's programming
- **Local-First Privacy**: All data stored locally, no cloud required

## Documentation

- **[Current roadmap and next queue](docs/planning/NEXT-BATCH-ROADMAP.md)** - Delivered work, remaining product tasks and the next batch
- **[Next-batch design package](docs/planning/next-batch-design/README.md)** - Agreed nutrition-analysis, terminal and dashboard design (independent review CLEAR; NI-01 daily analysis merged into `dev` via [PR #45](https://github.com/WPatryk/healthAsistant/pull/45); NI-02 weekly analysis and saved report merged into `dev` via [PR #47](https://github.com/WPatryk/healthAsistant/pull/47); later groups not started)
- **[Implementation kickoff prompt](docs/planning/next-batch-design/ROADMAP-KICKOFF-PROMPT.md)** - Starts each Nutrition Insights group in a new conversation; each group keeps its approval and merge gates
- **[GLOSSARY.md](GLOSSARY.md)** - Domain terms such as logged day, nutrition target and tolerance

- **[docs/README.md](docs/README.md)** - Complete project documentation
- **[docs/CLAUDE.md](docs/CLAUDE.md)** - AI agent system guide
- **[docs/GETTING-STARTED.md](docs/GETTING-STARTED.md)** - Quick start guide
- **[docs/PROJECT_ANALYSIS.md](docs/PROJECT_ANALYSIS.md)** - Technical analysis

## Development

### Scripts

**Training Data:**

- `npm run intervals:fetch` - Fetch data from intervals.icu
- `npm run intervals:analyze` - Analyze weekly training data
- `npm run scrape` - Scrape TrainingPeaks data

**Nutrition:**

- `npm run fitatu:import -- --file <export.csv>` - Import a Fitatu CSV export into weekly logs
- `npm run nutrition:analyze -- --date YYYY-MM-DD` - Print one day's imported intake against the nutrition plan's targets (writes nothing; see [nutrition analysis](docs/README.md#daily-nutrition-analysis))
- `npm run nutrition:analyze -- --week <ref> [--no-save]` - Print a week's analysis (`<ref>` is a `YYYY-MM-DD` date, `current`, `last` or N weeks ago) and save it to `reports/nutrition/<monday>_nutrition-week-report.md`; `--no-save` prints only (see [weekly nutrition analysis](docs/README.md#weekly-nutrition-analysis-and-saved-report))

**TrainingPeaks → intervals.icu Sync:**

- `npm run intervals:sync` - Sync TrainingPeaks workouts to intervals.icu
- `npm run tp:import-and-sync` - Combined scrape + sync workflow

**Testing:**

- `npm test` - Run test suite
- `npm run test:coverage` - Generate coverage report

Dates and relative week selectors use the process's local calendar. Impossible dates and partial or fractional week counts are rejected. See [calendar dates and week selectors](docs/WEEKLY_STORAGE.md#calendar-dates-and-week-selectors) for accepted syntax and timezone behavior across fetch, analysis, nutrition and sync.

### TrainingPeaks Sync Workflow

The scraper verifies the requested week and each day's content before saving. Confirmed rest days add no workouts. Missing or unreadable days abort the import, preserve the existing plan and stop the combined workflow before calendar sync. Durations such as `1h 30min` retain the full 90 minutes. A fully empty week saves an empty workout list; standalone sync rejects it without calendar writes.

Sync your coach's training plan from TrainingPeaks to intervals.icu with full automation and conflict resolution. The combined workflow `npm run tp:import-and-sync` runs both scraping and upload with interactive conflict resolution prompts. For non-interactive automated workflows, run the scraper and then run standalone sync with `--auto-update` (or shorthand `-y`):

```bash
# Preview changes (dry run)
npm run tp:import-and-sync -- --date 2026-01-13 --dry-run

# Execute sync with interactive prompts (scrape + upload)
npm run tp:import-and-sync -- --date 2026-01-13

# Automated non-interactive workflow (scrape first, then sync with auto-update)
npm run scrape -- 2026-01-13
npm run intervals:sync -- --date 2026-01-13 --auto-update

# Sync only (skip scraping if already done)
npm run intervals:sync -- --date 2026-01-13

# Auto-update shorthand (using -y flag)
npm run intervals:sync -- --date 2026-01-13 -y
```

**Core Features:**

- **Safe calendar matching** - External ID first, then the same date and name; unrelated events are preserved in interactive, automatic and dry-run sync.
- **Coach instruction refresh** - Description, coach notes, zones and managed-tag changes use conflict resolution. Unchanged mapped content is skipped; personal tags and unrelated calendar metadata are preserved.
- ✅ **Idempotent sync** - Safe to re-run, no duplicates created
- ✅ **Interactive conflict resolution** - Choose to keep/update/create events
- ✅ **Preserves user edits** - intervals.icu is source of truth for actual data
- ✅ **Completed workout protection** - Never modifies workouts with activity data
- ✅ **Tracks sync state** - Uses external_id for reliable matching

**Enhancements:**

- ✅ **Auto-update mode** (`-y` / `--auto-update`) - Non-interactive sync for automation
- ✅ **Smart workout names** - Extracts meaningful names from descriptions
- ✅ **Type comparison** - Detects when workout type changes (Run → Bike)
- ✅ **Granular tagging system**:
  - `tp-sync` - Base tag for all synced workouts
  - `tt-coach-plan` - Auto-added when workout has trainer notes
  - Activity tags - `run`, `bike`, `swim`, `gym`, `yoga`, `rest`, `other`
  - Enables powerful filtering in intervals.icu

### AI Agents

Use slash commands to interact with AI agents:

- `/medical-trainer` - ACL injury specialist
- `/triathlon-coach` - Training analysis
- `/plan-week` - Integrated weekly planning

See [docs/CLAUDE.md](docs/CLAUDE.md) for complete agent documentation.

## Technology Stack

### Core

- **TypeScript 5.7** - Strict type safety with full type checking
- **Node.js** - ESM modules
- **Zod** - Runtime validation schemas
- **dotenv** - Environment variable management

### Testing & Quality

- **Vitest** - Fast unit and integration testing with 1269 passing tests (48 test files)
- **ESLint** - Code linting with TypeScript rules
- **Prettier** - Code formatting
- **Husky** - Git hooks for code quality
- **63.15% Test Coverage** - Comprehensive coverage of core modules (77.51% function coverage)

### Integrations

- **Playwright** - Web scraping automation
- **Intervals.icu API** - Training data with retry logic and caching
- **TrainingPeaks** - Coach plan import

### AI System

- **Claude Code** - AI agent orchestration
- **7 Specialized Agents** - Domain experts for health management

## License

MIT

---

**Note**: This is a personal health management system. All health data is stored locally for privacy.

### Training comparison

Run `npm run nutrition:analyze -- --week last --training` to print and save planned sessions/minutes beside recorded activities, moving minutes and training load in the weekly nutrition report. Add `--no-save` to prevent all writes. Without `--training`, activities are not read. The flag requires `--week` (usage errors exit 2).

Missing planned duration is unknown; recorded sums say how many activities supplied a value. Missing activities means "no training data"; an empty valid file means known zero. A plan entry without sessions is unknown and gets no presence mismatch. Malformed activities, wrong week, duplicate ids or incomplete publication exit 1 and preserve an existing report. No logged nutrition days means nothing saved. Existing dietary calorie lines remain; the comparison adds no energy estimates, scores or advice. See [the contract](docs/planning/next-batch-design/CONTRACTS.md).
