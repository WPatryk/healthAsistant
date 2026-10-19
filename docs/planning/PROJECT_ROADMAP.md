# Health Assistant - Project Roadmap & Analysis

> [!IMPORTANT]
> **SUPERSEDED / HISTORICAL PLANNING DOCUMENT**
> This document is retained for historical context and architecture analysis. Active planning, implementation phases, and current delivery state are authoritatively tracked in:
>
> - [Hybrid Implementation Plan](HYBRID_IMPLEMENTATION_PLAN.md) — Current delivery strategy and iterative progress
> - [Task Tracker](TASK_TRACKER.md) — Master implementation task tracker and dated maintenance log
>
> Forward-looking backlog items and architectural aspirational features remain preserved in [Section 6: Future Priorities (Backlog)](#6-future-priorities-backlog).

Storage maintenance note (2026-10-18): the activity/wellness repository implementations and their 39 tests described below are historical. Group10 now exercises the production weekly storage module through actual disk and fetch-to-analysis tests; see [current storage and testing guidance](../WEEKLY_STORAGE.md). Earlier coverage tables/counts remain dated snapshots, not new measurements. Independent review and merged delivery of Group10 remain pending.

**Date**: February 2026
**Branch**: feature/hybrid-iteration-1
**Last Review**: February 2, 2026

---

## Executive Summary

This document provides a comprehensive analysis of the current project state and defines the development roadmap for upcoming iterations. The primary focus is enabling **TrainingPeaks → intervals.icu synchronization** to establish intervals.icu as the single source of truth for training plans.

---

## 1. Current Project State

### 1.1 Documentation Audit

| Document                 | Last Updated | Status                  | Notes                          |
| ------------------------ | ------------ | ----------------------- | ------------------------------ |
| `SYSTEM_OVERVIEW.md`     | Dec 2025     | ✅ Current              | Accurate command reference     |
| `README.md`              | Nov 2025     | ✅ Current              | Comprehensive, well-structured |
| `PROJECT_ANALYSIS.md`    | Dec 2025     | ⚠️ Minor updates needed | References "6 agents" (now 7)  |
| `GETTING-STARTED.md`     | Nov 2025     | ✅ Current              | Good onboarding guide          |
| `AGENT-COMMUNICATION.md` | Nov 2025     | ⚠️ Minor updates needed | References "6 agents" (now 7)  |
| `CLAUDE.md`              | Nov 2025     | ✅ Current              | Architecture documentation     |

**Action Required**: Update agent count references from 6 to 7 (Training Analyst added).

### 1.2 Codebase Architecture

```
src/
├── clients/           # API clients (intervals.icu)
│   └── intervals-client.ts  # GET: wellness, activities, events
│                            # POST: createEvent (planned workouts)
│                            # PUT: updateEvent, wellness updates
│                            # DELETE: deleteEvent
├── intervals/         # intervals.icu data processing
│   ├── fetch-week-data.ts      # CLI: npm run intervals:fetch
│   ├── analyze-week.ts         # CLI: npm run intervals:analyze
│   ├── analyze-recovery.ts     # Recovery metrics
│   ├── analyze-training.ts     # Training load analysis
│   ├── analyze-wellness.ts     # Wellness summaries
│   ├── calculate-fitness.ts    # CTL/ATL/TSB calculations
│   ├── plan-comparison/        # Plan vs actual analysis
│   └── sync/                   # ✅ NEW: TrainingPeaks sync
│       ├── cli.ts              # CLI: npm run intervals:sync
│       ├── import-and-sync.ts  # CLI: npm run tp:import-and-sync
│       ├── sync-week.ts        # Sync orchestration
│       ├── mapper.ts           # TP → intervals.icu transformation
│       ├── conflict-resolver.ts # Event matching & conflicts
│       └── interactive.ts      # User prompts for conflicts
├── scrapers/          # TrainingPeaks scraper
│   ├── trainingpeaks-scraper.ts  # Week scraping + discipline inference
│   ├── pages/                     # Page Object Model
│   └── inspect-trainingpeaks.ts  # Debug tool
├── repositories/      # Data access layer
├── types/             # TypeScript types + Zod schemas
└── utils/             # Shared utilities
    └── cli-helpers.ts # Shared CLI argument parsing
```

### 1.3 Test Coverage Analysis

| Module                               | Coverage | Status        | Priority |
| ------------------------------------ | -------- | ------------- | -------- |
| `src/clients/`                       | 92%      | ✅ Excellent  | -        |
| `src/intervals/plan-comparison/`     | 94%      | ✅ Excellent  | -        |
| `src/intervals/sync/`                | ~95%     | ✅ Excellent  | -        |
| `src/intervals/analyze-training.ts`  | 100%     | ✅ Excellent  | -        |
| `src/intervals/analyze-wellness.ts`  | 100%     | ✅ Excellent  | -        |
| `src/intervals/calculate-fitness.ts` | 100%     | ✅ Excellent  | -        |
| `src/intervals/analyze-recovery.ts`  | 100%     | ✅ Excellent  | -        |
| `src/utils/date-helpers.ts`          | 100%     | ✅ Excellent  | -        |
| `src/utils/config.ts`                | 100%     | ✅ Excellent  | -        |
| `src/utils/credentials.ts`           | 100%     | ✅ Excellent  | -        |
| `src/intervals/` (other)             | 0-22%    | ⚠️ Needs work | Medium   |
| `src/scrapers/`                      | 0%       | ❌ None       | Medium   |
| `src/repositories/`                  | 0%       | ❌ None       | Low      |

**Overall Coverage**: ~70% (Function Coverage: ~84%)
**Test Count**: 843 tests across 27 test files (Updated Feb 2026) ✅

### 1.4 Key Capabilities - ✅ ACHIEVED

**Current Flow (Full Sync - IMPLEMENTED)**:

```
TrainingPeaks ──[scrape]──> JSON file ──[sync]──> intervals.icu
                                                        │
                                                        ▼
                                              Single Source of Truth
                                                        │
                                                        ▼
                                               Analysis & Reports
```

**Commands Available**:

- `npm run scrape -- --date YYYY-MM-DD` - Scrape TrainingPeaks
- `npm run intervals:sync -- --date YYYY-MM-DD` - Sync to intervals.icu
- `npm run tp:import-and-sync -- --date YYYY-MM-DD` - Combined workflow
- `npm run intervals:analyze -- --date YYYY-MM-DD` - Analyze week data

**API Methods Implemented**: `createEvent()`, `updateEvent()`, `deleteEvent()`, `getEvents()`

---

## 2. ✅ COMPLETED: TrainingPeaks → intervals.icu Sync

### 2.1 Overview

**Status**: ✅ Feature Complete + Enhanced (January 8, 2026)

Automatic synchronization of training plans from TrainingPeaks to intervals.icu is fully implemented and enhanced beyond MVP requirements, making intervals.icu the single source of truth for:

- Planned workouts (from real coach)
- Completed activities (from device sync)
- Wellness data (from wearables)
- Plan adherence analysis

**Production Status**: Successfully used in production for weekly planning workflow.

### 2.1.1 Features Implemented

**Core Features** (MVP):

- **Sync Command**: `npm run intervals:sync` - Sync TrainingPeaks plans to intervals.icu
- **Combined Workflow**: `npm run tp:import-and-sync` - Scrape + Sync in one command
- **Dry Run Mode**: Preview changes without syncing (`--dry-run`)
- **Interactive Conflict Resolution**: Choose to keep, update, or create new events
- **Idempotent**: Safe to re-run without creating duplicates

**Enhancements** (Beyond MVP):

- **Auto-Update Mode**: Non-interactive sync (`--auto-update` / `-y`) for automated workflows
- **Smart Workout Names**: Extract meaningful names from descriptions when title is "Untitled Workout"
- **Discipline Inference**: Smart detection of workout type from Polish/English content
- **Mapped Content Comparison**: Conflict detection compares mapper-owned fields, including description (coach notes and zones) and managed tags; unrelated metadata and personal tags do not cause changes. Matching uses external ID or the same date and name, without a positional fallback. See [group 01 evidence and review status](../../.planning/feature-hybrid-iteration-1/group-01/SUMMARY.md).
- **Granular Tagging System** (January 8, 2026):
  - `tp-sync`: Base tag for all synced workouts (replaces `trainingpeaks-sync`)
  - `tt-coach-plan`: Automatically added when workout has trainer notes
  - Activity type tags: `run`, `bike`, `swim`, `gym`, `yoga`, `rest`, `other`
  - Enables better filtering and organization in intervals.icu

### 2.2 Technical Requirements

#### 2.2.1 API Client Extension

**File**: `src/clients/intervals-client.ts`

Add POST/PUT/DELETE methods for events:

```typescript
// Create a new planned workout/event
public async createEvent(event: CreateEventRequest): Promise<EventData>

// Update an existing event
public async updateEvent(eventId: string, event: Partial<CreateEventRequest>): Promise<EventData>

// Delete an event
public async deleteEvent(eventId: string): Promise<void>

// Bulk create events (efficient for weekly plans)
public async createEvents(events: CreateEventRequest[]): Promise<EventData[]>
```

**API Reference**: https://intervals.icu/api/v1/docs/swagger-ui/index.html

#### 2.2.2 Data Transformation Layer

**New File**: `src/intervals/sync/trainingpeaks-to-intervals.ts`

Convert TrainingPeaks workout format to intervals.icu event format:

```typescript
interface TrainingPeaksWorkout {
  day: string;
  date: string;
  type: string;
  title: string;
  duration_minutes?: number;
  description?: string;
  // ...
}

interface IntervalsEvent {
  start_date_local: string;
  category: string;
  name: string;
  description?: string;
  moving_time?: number;
  load_target?: number;
  // ...
}
```

#### 2.2.3 Sync Command

**New CLI**: `npm run intervals:sync`

```bash
# Sync current week's plan
npm run intervals:sync

# Sync specific week
npm run intervals:sync -- --date 2026-01-06

# Sync from existing scraped file
npm run intervals:sync -- --file data/training/plans/trainer-plan-2026-01-06.json

# Dry run (preview without syncing)
npm run intervals:sync -- --dry-run
```

#### 2.2.4 Conflict Resolution

Handle scenarios where:

- Event already exists (update vs skip)
- Event was modified in intervals.icu (preserve user changes?)
- Event was deleted in intervals.icu (re-create?)

**Strategy**: Use event metadata/tags to track source:

```json
{
  "name": "Easy Run",
  "description": "...",
  "tags": ["trainingpeaks-sync", "coach-plan"],
  "external_id": "tp-2026-01-06-run-1"
}
```

### 2.3 Implementation Tasks

| Task                                        | Effort | Dependencies |
| ------------------------------------------- | ------ | ------------ |
| Research intervals.icu Events API           | 2h     | None         |
| Add POST/PUT/DELETE event methods to client | 4h     | Research     |
| Add Zod schemas for event creation          | 1h     | API methods  |
| Create TrainingPeaks → intervals.icu mapper | 3h     | Schemas      |
| Implement sync CLI command                  | 3h     | Mapper       |
| Add conflict detection & resolution         | 2h     | Sync CLI     |
| Write unit tests (80% coverage)             | 4h     | All above    |
| Integration testing                         | 2h     | Unit tests   |
| Update documentation                        | 1h     | All above    |

**Total Estimated Effort**: 22 hours

### 2.4 Success Criteria

**MVP Requirements**:

- [x] Can sync a week's plan from TrainingPeaks to intervals.icu
- [x] Events appear correctly in intervals.icu calendar
- [x] Plan comparison uses synced events as source
- [x] Dry-run mode shows what would be synced
- [x] Conflict handling works correctly (interactive + auto-update)
- [x] **843 tests passing** (27 test files), pre-commit hooks green (Updated Feb 2026)
- [x] Documentation updated

**Enhancements Delivered**:

- [x] Auto-update mode (`-y` flag) for non-interactive workflows
- [x] Smart workout name extraction
- [x] Type comparison in conflict detection
- [x] Granular tagging system for better organization

---

## 3. Priority 2: Test Coverage Improvement ✅ COMPLETED

### 3.1 Current State (Updated January 11, 2026)

```
Total Coverage: 63.15% statements, 77.51% functions
Test Suite: 605 tests passing (17 test files)
Target Coverage: 80% (Deferred - core coverage achieved)
```

**Major Progress**: Test coverage significantly improved from ~35% to 63.15%

- **Phase 1**: Added 24 tests for recovery summaries and AI insights (+5.97%)
- **Phase 2**: Added 19 tests for data fetching and analysis (+3.57%)
- **Core modules**: intervals/ at 73.9%, excellent coverage of business logic

### 3.2 Priority Test Areas

| File/Module                         | Original | Current | Target | Status         |
| ----------------------------------- | -------- | ------- | ------ | -------------- |
| `intervals/analyze-training.ts`     | 0%       | 100%    | 80%    | ✅ Complete    |
| `intervals/analyze-wellness.ts`     | 0%       | 100%    | 80%    | ✅ Complete    |
| `intervals/calculate-fitness.ts`    | 0%       | 100%    | 80%    | ✅ Complete    |
| `intervals/analyze-recovery.ts`     | 65%      | 100%    | 80%    | ✅ Complete    |
| `intervals/sync/*.ts`               | 0%       | ~95%    | 80%    | ✅ Complete    |
| `utils/date-helpers.ts`             | 61%      | 100%    | 80%    | ✅ Complete    |
| `utils/config.ts`                   | 0%       | 100%    | 80%    | ✅ Complete    |
| `utils/credentials.ts`              | 0%       | 100%    | 80%    | ✅ Complete    |
| `intervals/analyze-week.ts`         | 0%       | ~20%    | 80%    | ⚠️ In Progress |
| `intervals/fetch-week-data.ts`      | 9%       | ~20%    | 80%    | ⚠️ In Progress |
| `scrapers/trainingpeaks-scraper.ts` | 0%       | 0%      | 60%    | ❌ Not Started |
| `repositories/*.ts`                 | 0%       | 0%      | 80%    | ❌ Not Started |

**Effort Remaining**: ~8-10 hours to reach 80% target

### 3.3 Testing Strategy

1. **Unit Tests** (Vitest)
   - Pure functions: Full coverage
   - API clients: Mock fetch, test error handling
   - CLI parsing: Test argument combinations

2. **Integration Tests**
   - File I/O: Use temp directories
   - API calls: Use MSW or similar mock server

3. **E2E Tests** (Playwright - for scrapers)
   - Test against TrainingPeaks demo account
   - Run in CI with headless browser

---

## 4. Priority 3: Code Quality & DRY

### 4.1 ✅ Completed Fixes

- [x] Removed duplicate `parseDuration` from trainingpeaks-scraper.ts
- [x] Extracted shared CLI helpers to `cli-helpers.ts`
- [x] Removed `waitForTimeout` from tests/setup.ts
- [x] Fixed async function without await in `runComparison`
- [x] Implemented comprehensive conflict resolution with type comparison
- [x] Added granular tagging system for better data organization
- [x] Standardized error handling in sync workflow

### 4.2 Remaining Items

| Issue                            | Location                 | Effort | Priority |
| -------------------------------- | ------------------------ | ------ | -------- |
| Standardize logging              | Multiple files           | 2h     | Medium   |
| Add checkpoint/resume to scraper | trainingpeaks-scraper.ts | 3h     | Low      |
| Add data validation layer        | New module               | 2h     | Medium   |
| Error tracking/monitoring        | New module               | 2h     | Low      |

**Total Estimated Effort**: 9 hours

---

## 5. Priority 4: Documentation Updates

### 5.1 ✅ Completed Updates

- [x] Updated TP_TO_INTERVALS_PLAN.md with current state (v2.4)
- [x] Documented all 4 enhancements beyond MVP
- [x] Updated test counts (163 → 605 tests, Jan 2026)
- [x] Documented granular tagging system
- [x] Updated PROJECT_ROADMAP.md with completion status

### 5.2 Remaining Updates

| Document               | Change                              | Effort | Priority |
| ---------------------- | ----------------------------------- | ------ | -------- |
| PROJECT_ANALYSIS.md    | Update agent count (6→7)            | 15m    | Medium   |
| AGENT-COMMUNICATION.md | Update agent count (6→7)            | 15m    | Medium   |
| README.md              | Add sync command documentation      | 30m    | High     |
| New: SYNC_GUIDE.md     | TrainingPeaks → intervals.icu guide | 1h     | Low      |

**Total Estimated Effort**: 2 hours

---

## 6. Future Priorities (Backlog)

### 6.1 Short Term (1-3 months)

| Feature                    | Description                | Effort |
| -------------------------- | -------------------------- | ------ |
| Multi-week sync            | Sync entire training block | 4h     |
| Garmin Connect integration | Direct wellness sync       | 8h     |
| Strava integration         | Activity import            | 6h     |
| Auto-sync scheduler        | Cron-based sync            | 2h     |

### 6.2 Medium Term (3-6 months)

| Feature                   | Description                     | Effort |
| ------------------------- | ------------------------------- | ------ |
| Web dashboard             | Visualize training data         | 20h    |
| Mobile app                | Quick logging                   | 40h    |
| ML workout classification | Auto-categorize activities      | 16h    |
| Predictive analytics      | Injury risk, fatigue prediction | 24h    |

### 6.3 Long Term (6-12 months)

| Feature                  | Description             | Effort |
| ------------------------ | ----------------------- | ------ |
| Real-time sync           | WebSocket-based updates | 12h    |
| Coach collaboration      | Share plans with coach  | 16h    |
| Multi-athlete support    | Family/team accounts    | 20h    |
| API for third-party apps | REST API                | 24h    |

---

## 7. Development Standards

### 7.1 Code Quality Gates

Before merging any PR:

- [ ] TypeScript strict mode passes (`npm run type-check`)
- [ ] ESLint passes with 0 errors (`npm run lint`)
- [ ] Prettier formatting applied (`npm run format`)
- [ ] Test coverage ≥80% for new code
- [ ] All existing tests pass

### 7.2 Commit Convention

```
<type>: <description>

Types:
- feat: New feature
- fix: Bug fix
- refactor: Code restructuring
- test: Adding tests
- docs: Documentation
- chore: Maintenance
```

### 7.3 Branch Strategy

```
main (production)
  └── feature/* (new features)
  └── fix/* (bug fixes)
  └── refactor/* (code improvements)
```

---

## 8. Recommended Iteration Plan

### Iteration 1: TrainingPeaks → intervals.icu Sync (2 weeks)

**Week 1**:

- Research intervals.icu Events API
- Implement POST/PUT/DELETE methods
- Create data transformation layer

**Week 2**:

- Implement sync CLI command
- Add conflict resolution
- Write tests (80% coverage)
- Update documentation

### Iteration 2: Test Coverage (1 week)

- Add tests for analyze-\*.ts modules
- Add tests for fetch-week-data.ts
- Add tests for credentials.ts
- Target: 70%+ overall coverage

### Iteration 3: Code Quality (1 week)

- Standardize logging
- Add checkpoint/resume to scraper
- Add data validation layer
- Documentation updates

### Iteration 4: Polish & Release (1 week)

- Integration testing
- Performance optimization
- Final documentation review
- Merge to main

---

## 9. Risks & Mitigations

| Risk                      | Impact | Mitigation                         |
| ------------------------- | ------ | ---------------------------------- |
| intervals.icu API changes | High   | Pin API version, monitor changelog |
| TrainingPeaks UI changes  | Medium | Selector-based tests, quick fixes  |
| Rate limiting             | Medium | Implement backoff, caching         |
| Data loss during sync     | High   | Dry-run mode, backup before sync   |

---

## 10. Success Metrics

| Metric                     | Current | Target | Timeline |
| -------------------------- | ------- | ------ | -------- |
| Test Coverage              | 35%     | 80%    | 4 weeks  |
| Sync Success Rate          | N/A     | 99%    | 2 weeks  |
| Documentation Completeness | 85%     | 100%   | 2 weeks  |
| ESLint Errors              | 0       | 0      | Maintain |

---

## Appendix A: API Research Notes

### intervals.icu Events API

**Endpoint**: `POST /api/v1/athlete/{athleteId}/events`

**Request Body** (preliminary):

```json
{
  "start_date_local": "2026-01-06",
  "category": "WORKOUT",
  "name": "Easy Run",
  "description": "Zone 2 recovery run",
  "type": "Run",
  "moving_time": 2400,
  "color": "#4CAF50",
  "indoor": false
}
```

**Note**: Verify exact schema against API documentation before implementation.

---

## Appendix B: TrainingPeaks Workout Schema

**Current scraped format**:

```json
{
  "day": "Monday",
  "date": "2026-01-06",
  "type": "Run",
  "title": "Easy Run",
  "duration_minutes": 40,
  "description": "Easy aerobic run, HR zone 2",
  "tss": 35,
  "intensity": "low"
}
```

---

_Document maintained by: Claude Code_
_Next review: After Iteration 1 completion_
