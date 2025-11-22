# intervals.icu Integration

This module provides integration with [intervals.icu](https://intervals.icu) to fetch and analyze training and wellness data for triathlon training.

## Overview

The intervals.icu integration consists of several components:

1. **API Client** (`scripts/clients/intervals-client.ts`) - REST API wrapper
2. **Data Fetcher** (`scripts/intervals/fetch-week-data.ts`) - CLI tool to fetch week data
3. **Data Analyzers** (Coming in Phase 4-7) - Process and analyze fetched data

## Setup

### 1. Get Your API Credentials

1. Log into [intervals.icu](https://intervals.icu)
2. Navigate to Settings → Developer Settings
3. Generate an API key
4. Copy your Athlete ID from the URL (e.g., `intervals.icu/athlete/i12345` → `i12345`)

### 2. Configure API Access

Copy the template configuration file:

```bash
cp config/intervals.json.template config/intervals.json
```

Edit `config/intervals.json` with your credentials:

```json
{
  "api_key": "your-api-key-here",
  "athlete_id": "your-athlete-id",
  "base_url": "https://intervals.icu/api/v1"
}
```

**Important:** `config/intervals.json` is gitignored to protect your credentials.

## Usage

### Fetch Week Data

The `fetch-week-data` script downloads wellness and activity data from intervals.icu and saves it to local JSON files.

#### Basic Usage

```bash
# Fetch current week
npm run intervals:fetch

# Fetch specific week (any day in the week)
npm run intervals:fetch -- --date 2025-11-18

# Fetch last week
npm run intervals:fetch -- --week last

# Fetch 2 weeks ago
npm run intervals:fetch -- --week 2

# Fetch date range (from specific date to today)
npm run intervals:fetch -- --from 2023-01-01

# Fetch date range (from specific date to specific date)
npm run intervals:fetch -- --from 2023-01-01 --to 2025-11-22
```

#### CLI Options

| Option | Short | Description | Example |
|--------|-------|-------------|---------|
| `--date` | `-d` | Specific date (any day in week) | `--date 2025-11-18` |
| `--week` | `-w` | Week selector: 'current', 'last', or number | `--week 2` |
| `--from` | | Start date for range (YYYY-MM-DD) | `--from 2023-01-01` |
| `--to` | | End date for range (YYYY-MM-DD, defaults to today) | `--to 2025-11-22` |
| `--force` | `-f` | Force refetch (overwrite existing) | `--force` |
| `--output` | `-o` | Custom output directory | `--output custom/dir` |

#### Examples

```bash
# Fetch current week
npm run intervals:fetch

# Fetch last week
npm run intervals:fetch -- --week last

# Fetch specific week (Monday will be calculated)
npm run intervals:fetch -- --date 2025-11-20

# Force refetch existing data
npm run intervals:fetch -- --date 2025-11-18 --force

# Fetch all data from 2023 onwards
npm run intervals:fetch -- --from 2023-01-01

# Fetch data for the year 2024
npm run intervals:fetch -- --from 2024-01-01 --to 2024-12-31

# Fetch last 3 months (example)
npm run intervals:fetch -- --from 2025-08-01 --to 2025-11-22

# Save to custom directory
npm run intervals:fetch -- --output my-data
```

### Output Files

Data is saved to two JSON files per week:

**Wellness Data:**
- Path: `data/health/wellness/YYYY-MM-DD_wellness.json`
- Contains: Daily wellness metrics (HRV, sleep, HR, etc.)

```json
{
  "fetched_at": "2025-11-22T10:00:00.000Z",
  "week_start": "2025-11-18",
  "count": 7,
  "wellness": [
    {
      "id": "2025-11-18",
      "restingHR": 45,
      "hrv": 65,
      "hrvRMSSD": 62,
      "hrvSDNN": 58,
      "weight": 70.5,
      "sleepSecs": 28800,
      "sleepQuality": 8,
      "avgSleepingHR": 42,
      "readiness": 85,
      "soreness": 3,
      "fatigue": 2,
      "stress": 2,
      "mood": 7,
      "motivation": 8
    }
  ]
}
```

**Activities Data:**
- Path: `data/training/analysis/YYYY-MM-DD_activities.json`
- Contains: All activities for the week

```json
{
  "fetched_at": "2025-11-22T10:00:00.000Z",
  "week_start": "2025-11-18",
  "count": 5,
  "activities": [
    {
      "id": "activity-123",
      "type": "Run",
      "name": "Morning Run",
      "start_date_local": "2025-11-18T07:00:00",
      "distance": 10000,
      "moving_time": 3600,
      "icu_training_load": 85,
      "avg_watts": 0,
      "avg_hr": 145,
      "max_hr": 165,
      "avg_cadence": 168
    }
  ]
}
```

## Features

### Date Range Fetching

Fetch historical data week-by-week with a single command:

- **Automatic week-by-week iteration**: Fetches data from start date to end date
- **Smart skip**: Automatically skips weeks with existing data (unless `--force`)
- **Progress tracking**: Shows real-time progress for each week
- **Error resilience**: Continues fetching remaining weeks if one fails
- **Rate limiting**: 1 second delay between weeks to respect API limits

Example output:
```
📅 Fetching 150 weeks from 2023-01-02 to 2025-11-17

   [1/150] Week 2023-01-02 ... ✓ (7 wellness, 5 activities)
   [2/150] Week 2023-01-09 ... ✓ (7 wellness, 6 activities)
   [3/150] Week 2023-01-16 ... skipped
   ...
```

### Retry Logic

The fetcher automatically retries failed API requests:

- **Network errors**: 3 retries with exponential backoff (2s, 4s, 8s)
- **Rate limiting (429)**: Wait 60 seconds before retry
- **Client errors (4xx)**: No retry (except rate limiting)
- **Server errors (5xx)**: 3 retries with exponential backoff

### Rate Limiting

- Automatic 500ms delay between API calls
- Respects intervals.icu rate limits
- Handles 429 responses gracefully

### Error Handling

All API errors are wrapped in `IntervalsApiError` with:

- HTTP status codes
- User-friendly error messages
- Detailed error context
- Helper methods (`isNotFound()`, `isUnauthorized()`, etc.)

### Data Validation

- Validates configuration before fetching
- Checks for existing data files (skip unless `--force`)
- Creates directories automatically
- Pretty-prints JSON for readability

## API Client

The `IntervalsApiClient` provides programmatic access to intervals.icu data:

```typescript
import { createClientFromConfig } from './clients/intervals-client.js';

// Create client from config file
const client = await createClientFromConfig('config/intervals.json');

// Test connection
await client.testConnection();

// Fetch wellness data
const wellness = await client.getWellness('2025-11-18', '2025-11-24');

// Fetch activities
const activities = await client.getActivities('2025-11-18', '2025-11-24');

// Fetch complete week (parallel requests)
const { wellness, activities } = await client.getWeekData('2025-11-18');

// Fetch athlete info
const athlete = await client.getAthlete();

// Fetch planned workouts
const events = await client.getEvents('2025-11-18', '2025-11-24');
```

See `scripts/clients/intervals-client.ts` for full API documentation.

## Data Types

All data types are defined in `scripts/interfaces/intervals-types.ts`:

- `WellnessData` - Daily wellness metrics (80+ fields)
- `ActivityData` - Activity details (50+ fields)
- `EventData` - Planned workouts
- `AthleteData` - Athlete profile and zones
- `WeeklyAnalysis` - Complete weekly analysis (for Phase 4+)

## Testing

Run the test suite:

```bash
# All tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Specific test file
npm test -- scripts/intervals/__tests__/fetch-week-data.test.ts
```

Current test coverage:
- **105 total tests** across 4 test files
- API client with full mocking
- Date helpers
- Error handling
- Fetch utilities

## Development Roadmap

### ✅ Phase 1-3: Completed

- [x] TypeScript interfaces and types
- [x] API client implementation
- [x] Error handling and retry logic
- [x] Data fetching CLI tool
- [x] Comprehensive test suite (105 tests)

### 🔄 Phase 4-7: Coming Next

- [ ] **Phase 4**: Data Analysis & Aggregation
  - Calculate wellness summaries
  - Calculate training summaries
  - Fitness metrics (CTL, ATL, TSB)

- [ ] **Phase 5**: Recovery Analysis
  - HRV vs load correlation
  - Sleep quality assessment
  - Red flag detection
  - Recommendations engine

- [ ] **Phase 6**: Plan vs Actual Comparison
  - Compare with planned workouts
  - Compliance tracking
  - Session matching

- [ ] **Phase 7**: Report Generation
  - Weekly analysis reports
  - Markdown/HTML output
  - Charts and visualizations

## Troubleshooting

### Authentication Errors (401)

```
Error: Invalid API key or athlete ID
```

**Solution:**
1. Verify your API key in `config/intervals.json`
2. Check athlete ID format (should match your intervals.icu URL)
3. Regenerate API key if necessary

### Rate Limiting (429)

```
Error: Rate limit exceeded
```

**Solution:**
- The fetcher automatically retries after 60 seconds
- Reduce request frequency if this persists

### No Data Found (404)

```
Error: No data found for this date range
```

**Solution:**
- Verify the date range has data in intervals.icu
- Check that wellness/activities were logged for those dates

### Network Errors

```
Error: Failed to fetch from intervals.icu
```

**Solution:**
1. Check internet connection
2. Verify intervals.icu is accessible
3. The fetcher will auto-retry 3 times

## Contributing

When adding new features:

1. Update TypeScript interfaces in `scripts/interfaces/intervals-types.ts`
2. Add corresponding tests in `scripts/intervals/__tests__/`
3. Update this README with usage examples
4. Ensure all tests pass: `npm test`

## Resources

- [intervals.icu API Documentation](https://intervals.icu/api-docs.html)
- [Swagger UI](https://intervals.icu/api/v1/docs/swagger-ui/index.html)
- [intervals.icu Forum](https://forum.intervals.icu/)

## License

MIT
