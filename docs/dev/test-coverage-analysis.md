# Test Coverage Analysis: Reaching 80% Coverage

**Current Coverage:** 53.61% (Statements) | 55.54% (Branches) | 65.37% (Functions)
**Target Coverage:** 80%+
**Gap to Close:** ~27% coverage improvement needed

---

## Coverage Snapshot by Directory

| Directory | Statements | Branches | Functions | Lines | Status |
|-----------|-----------|----------|-----------|-------|--------|
| `src/clients` | 75.86% | 74.44% | 80.48% | 75.65% | ✅ Good |
| `src/intervals` | 55.04% | 57.49% | 64.67% | 52.46% | ⚠️ Needs Work |
| `src/repositories` | 0% | 0% | 0% | 0% | 🚫 Skip (CLI) |
| `src/scrapers` | 0% | 0% | 0% | 0% | 🚫 Skip (E2E) |
| `src/types` | 91.66% | 100% | 50% | 91.66% | ✅ Good |
| `src/utils` | 90.59% | 88.17% | 85.1% | 90.4% | ✅ Good |

---

## Priority Matrix: Files to Test

### Phase 1: Quick Wins (Estimated +12-15% coverage)

#### P1: `generate-recovery-summary.ts` (0% → 95%)

**Impact:** HIGH (4-5% overall coverage gain)
**Difficulty:** Easy
**Type:** Pure business logic

**Current Status:**
- Lines 33-277 completely untested
- Exports 1 main function: `generateRecoverySummary()`
- Pure business logic: takes recovery data, generates markdown

**What to Test:**
- Generate summary with various recovery statuses (well_recovered, recovering, fatigued, at_risk)
- Verify markdown includes all expected sections (status, metrics, recommendations, insights)
- Test output directory creation
- Test file path generation
- Test with missing optional data (null values)
- Edge cases for different recovery scenarios

**Testing Approach:**
- Mock filesystem (mkdirSync, writeFileSync)
- Test markdown generation logic
- Validate output structure and content
- Test date formatting and file naming

---

#### P2: `save-ai-insights.ts` (0% → 95%)

**Impact:** MEDIUM-HIGH (3-4% overall coverage gain)
**Difficulty:** Easy
**Type:** Pure file I/O

**Current Status:**
- Lines 26-431 completely untested
- Pure file I/O functions: `saveAIInsights()`, `loadAIInsights()`
- No complex business logic

**What to Test:**
- Save AI insights to JSON and Markdown files
- Load AI insights from JSON file
- Handle missing files gracefully (returns null)
- Create nested directories
- Validate JSON structure
- Test with null/undefined data
- Test file path generation for different contexts

**Testing Approach:**
- Mock filesystem (writeFileSync, readFileSync, existsSync)
- Test JSON serialization/deserialization
- Test file path construction
- Error handling for invalid JSON

---

### Phase 2: Targeted Additions (Estimated +15-20% coverage)

#### P3: `fetch-week-data.ts` (23.93% → 70%)

**Impact:** HIGH (8-10% overall coverage gain)
**Difficulty:** Medium
**Type:** Mixed (40% business logic, 60% CLI)

**Current Coverage:**
```
TESTED (23.93%):
✓ parseCliArgs() (partially)
✓ calculateMondayFromOptions (via import)
✓ saveWellnessData()
✓ saveActivitiesData()
✓ saveEventsData()
✓ dataFilesExist()
✓ withRetry()
✓ rateLimitDelay()

UNTESTED (76%):
✗ fetchSingleWeek() - Lines 216-246
✗ fetchDateRange() - Lines 251-319
✗ fetchWeekData() main - Lines 324-467 (CLI orchestration - SKIP)
```

**What to Test:**
- `fetchSingleWeek()` with mocked API client
- `fetchDateRange()` with various date ranges
- Week calculation edge cases
- Progress tracking during batch fetches
- Skip existing files logic

**What to SKIP:**
- `fetchWeekData()` main function (lines 324-467) - CLI orchestration
- Date validation user feedback (lines 330-349)
- Interactive user prompts

---

#### P4: `analyze-week.ts` (27.35% → 75%)

**Impact:** HIGH (6-8% overall coverage gain)
**Difficulty:** Medium
**Type:** Mixed (50% business logic, 50% CLI)

**Current Coverage:**
```
TESTED (27.35%):
✓ getTrendIndicator()
✓ extractComparisonData()
✓ loadWeeklyAnalysis()
✓ generateComparisonReport()

UNTESTED (72.65%):
✗ parseCliArgs() - Lines 62-91
✗ analyzeWeek() main - Lines 96-282 (CLI orchestration - SKIP)
✗ runComparison() main - Lines 478-540 (CLI orchestration - SKIP)
✗ Edge cases in existing functions
```

**What to Test:**
- Extend `extractComparisonData()` edge cases (null values, missing data)
- Extend `generateComparisonReport()` formatting edge cases
- CSV report generation logic
- Trend calculation boundary conditions
- Comparison with missing previous week data

**What to SKIP:**
- `analyzeWeek()` main function - CLI orchestration
- `runComparison()` main function - CLI orchestration
- User input parsing and validation

---

### Phase 3: Optimization (Estimated +5-8% coverage)

#### P5: `analyze-recovery.ts` (71.42% → 90%)

**Impact:** MEDIUM (3-4% overall coverage gain)
**Difficulty:** Medium
**Type:** Pure business logic

**Current Status:** Already 71% covered - just needs edge cases

**Uncovered Lines:** 77-80, 485, 490-492

**What to Test:**
- Edge cases in `generateRecoveryRecommendations()`
- Specific contextual recovery insights
- Borderline fatigue status scenarios
- Recovery with missing wellness data
- Extreme fatigue conditions

---

#### P6: `calculate-fitness.ts` (91.3% → 98%)

**Impact:** LOW (2-3% overall coverage gain)
**Difficulty:** Easy
**Type:** Pure business logic

**Current Status:** Already 91% covered - minimal gaps

**Uncovered Lines:** 123, 172, 188-189

**What to Test:**
- EMA calculation edge cases (zero values)
- Interval boundaries
- Initial state scenarios (no previous data)
- Fitness trend calculations with sparse data

---

## Files to SKIP (Not Worth Testing)

### CLI Orchestration Files (Skip)

**Why:** Heavy on I/O, little business logic, better suited for integration tests

- `src/intervals/sync/cli.ts` (0%) - Pure command dispatcher
- `src/intervals/sync/sync-week.ts` (0%) - Workflow orchestration
- `src/intervals/sync/interactive.ts` (0%) - User prompts
- `src/intervals/fetch-week-data.ts` main function - CLI orchestration
- `src/intervals/analyze-week.ts` main function - CLI orchestration

### Integration-Heavy Files (Skip)

**Why:** Require extensive mocking of multiple systems, low ROI

- `src/repositories/` (0%) - Database wrapper, CLI-only calls
- `src/scrapers/` (0%) - Playwright UI automation (needs E2E tests)

### Type Definitions (Cannot Test)

- `src/types/` files - No executable logic
- `src/utils/performance.ts` - Telemetry instrumentation only

---

## Implementation Roadmap

### Week 1: Quick Wins
**Target:** +12-15% coverage (65-68% total)

1. ✅ Test `generate-recovery-summary.ts` (0% → 95%)
2. ✅ Test `save-ai-insights.ts` (0% → 95%)

### Week 2: Core Business Logic
**Target:** +15-20% coverage (78-83% total)

3. ✅ Expand `fetch-week-data.ts` tests (23% → 70%)
4. ✅ Expand `analyze-week.ts` tests (27% → 75%)

### Week 3: Polish & Optimization
**Target:** +5-8% coverage (83-88% total)

5. ✅ Fill gaps in `analyze-recovery.ts` (71% → 90%)
6. ✅ Fill gaps in `calculate-fitness.ts` (91% → 98%)

---

## Expected Outcome

**Starting Coverage:** 53.61%
**After Phase 1:** ~68%
**After Phase 2:** ~83%
**After Phase 3:** ~88%

**Target Achieved:** ✅ 80%+ coverage with focused effort on 6 key files

---

## Testing Standards (from CLAUDE.md)

- Default to `mockReturnValue`, not `mockReturnValueOnce`
- Use idiomatic methods: `mockResolvedValue(x)` not `mockImplementation(() => x)`
- Test describes intent: "generates markdown with well-recovered status" not "sets markdown to ..."
- Boolean params: Use object params `doWork({ isWithExtraEffort: true })`
- Getters: `find*` returns undefined, `get*` never returns undefined (throws)

---

## Current Test Count

**Total Tests:** 514 passing
**Test Files:** 15

**After Completion (Estimated):**
- Total Tests: ~650-700
- Test Files: ~18-20
- Coverage: 80-88%
