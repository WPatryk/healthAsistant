# TrainingPeaks Automated Scraper (TypeScript)

Automatically import weekly training plans from TrainingPeaks using TypeScript and Playwright.

## Quick Start

### 1. Install Dependencies

```bash
cd /home/user/healthAsistant
npm install
```

This installs:
- TypeScript
- Playwright (browser automation)
- tsx (TypeScript execution)
- Type definitions

### 2. Setup Credentials (First Time Only)

```bash
cp config/trainingpeaks.json.template config/trainingpeaks.json
```

Edit `config/trainingpeaks.json` with your TrainingPeaks login:
```json
{
  "username": "your_email@example.com",
  "password": "your_password",
  "base_url": "https://home.trainingpeaks.com",
  "calendar_url": "https://home.trainingpeaks.com/athlete/calendar"
}
```

**Security Note:** This file is gitignored and stays local only.

### 3. Install Playwright Browsers

```bash
npx playwright install chromium
```

This downloads the Chromium browser for automation.

### 4. Test Login

```bash
npm run inspect
```

This will:
- Open a browser window
- Log you into TrainingPeaks
- Navigate to your calendar
- Keep browser open for inspection

Press Enter in terminal when done.

### 5. Inspect DOM Structure (IMPORTANT)

The scraper needs to know the exact CSS selectors for TrainingPeaks' calendar.

**In the open browser:**
1. Right-click on a workout in your calendar → "Inspect Element"
2. Note the CSS classes/IDs for:
   - Calendar day containers (usually has data-date attribute)
   - Workout title elements
   - Workout description/details
   - Duration/time fields
   - Discipline indicators (swim/bike/run icons or text)

**Example selectors to look for:**
```javascript
// Day container
'.calendar-day[data-date="2025-11-18"]'

// Workout cards within a day
'.workout-card', '.planned-workout', '.calendar-workout'

// Workout title
'.workout-title', '.workout-name', 'h3.title'

// Workout description
'.workout-description', '.workout-details', '.notes'

// Duration
'.duration', '.workout-time', 'span.time'
```

### 6. Update Scraper Selectors (If Needed)

The scraper uses **Page Object Model** architecture with selectors already configured.

**If selectors need updating** (e.g., TrainingPeaks changed their UI):

Edit Page Object files:
- `scripts/scrapers/pages/LoginPage.ts` - Login form elements
- `scripts/scrapers/pages/CalendarPage.ts` - Calendar and workout elements

**Current selectors (verified working as of Nov 2025):**
```typescript
// LoginPage.ts
usernameInput: input[id="Username"]
passwordInput: input[id="Password"]
loginButton: button[id="btnSubmit"]
cookieConsentButton: button:has-text("Accept All")
athleteName: div[class="trainingPeaksAthleteHomeHeader"]

// CalendarPage.ts
calendarContainer: .calendars
dayContainer: .dayContainer[data-date="YYYY-MM-DD"]
activitiesContainer: .activities
workoutCards: .activity.workout
workoutTitle: .newActivityUItitle
duration: .keyStats .duration .value
description: .userPreferredFields .description
coachComments: .userPreferredFields .coachComments
```

### 7. Run the Scraper

```bash
npm run scrape 2025-11-18
```

**Note:** You can provide **any date** (not just Monday). The scraper automatically finds the Monday of that week and scrapes Monday-Sunday.

**Options:**
- `npm run scrape 2025-11-18` - Run in headless mode (no window)
- `npm run scrape 2025-11-18 -- --no-headless` - Show browser window (debugging)

### 8. Use from Claude

Once configured, use the `/import-trainer-plan` command in Claude:

```
/import-trainer-plan
```

Choose "Automatic" mode and provide the week start date.

## Files

- **trainingpeaks-scraper.ts**: Main scraper script (TypeScript)
- **inspect-trainingpeaks.ts**: Helper to inspect DOM structure (TypeScript)
- **../../config/trainingpeaks.json**: Credentials (gitignored)
- **../../data/training/plans/trainer-plan-*.json**: Output files

## NPM Scripts

| Command | Description |
|---------|-------------|
| `npm install` | Install all dependencies |
| `npm run scrape <date>` | Run the scraper for a specific week |
| `npm run inspect` | Open browser for DOM inspection |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run type-check` | Check TypeScript types without building |

## Troubleshooting

### Login Fails
- Check credentials in `config/trainingpeaks.json`
- Run inspector to verify: `npm run inspect`
- TrainingPeaks may require 2FA - you'll need to handle this manually in browser

### No Workouts Scraped
- TrainingPeaks DOM structure likely changed
- Run inspector and update selectors in `scripts/scrapers/pages/CalendarPage.ts`
- Check browser screenshot: `data/screenshots/trainingpeaks-YYYY-MM-DD.png`

### TypeScript Errors
- Make sure dependencies are installed: `npm install`
- Check TypeScript version: `npx tsc --version`
- Run type check: `npm run type-check`

### Playwright Errors
- Install browsers: `npx playwright install chromium`
- Check Playwright version: `npx playwright --version`

### Import Errors
- Date can be any day of the week (scraper auto-finds Monday)
- Format must be YYYY-MM-DD
- Check that Node.js is installed: `node --version` (need v18+)
- Try manual import as fallback

## Current Status

✅ **Fully Functional**: The scraper is production-ready with:
- Page Object Model architecture
- Verified TrainingPeaks selectors (as of Nov 2025)
- Auto-detection of week Monday
- Cookie consent handling
- Race condition prevention
- Performance optimizations (4x-5x faster)

**If TrainingPeaks updates their UI**, update selectors in:
- `scripts/scrapers/pages/LoginPage.ts`
- `scripts/scrapers/pages/CalendarPage.ts`

Use `npm run inspect` to identify new selectors if needed.

## Alternative: Manual Import

If automatic scraping is too complex, you can always use manual import:

1. Open TrainingPeaks in your browser
2. Copy your weekly workouts
3. Run `/import-trainer-plan` in Claude
4. Choose "Manual" mode
5. Paste the workouts

## Development

### Project Structure
```
scripts/scrapers/
├── pages/
│   ├── LoginPage.ts            # Login page object
│   ├── CalendarPage.ts         # Calendar page object
│   └── index.ts                # Barrel export
├── trainingpeaks-scraper.ts    # Main scraper
├── inspect-trainingpeaks.ts    # DOM inspector
└── README.md                   # This file

config/
├── trainingpeaks.json          # Credentials (gitignored)
└── trainingpeaks.json.template # Template

data/
├── training/plans/             # Scraped weekly plans
└── screenshots/                # Debug screenshots (gitignored)

package.json                    # Dependencies
tsconfig.json                   # TypeScript config
```

### Adding Features

The scraper is written in TypeScript with full type safety. To add features:

1. Edit the TypeScript files
2. Run `npm run type-check` to verify types
3. Test with `npm run scrape <date> -- --no-headless`
4. Build if needed: `npm run build`

### Type Definitions

Key interfaces in `trainingpeaks-scraper.ts`:
- `Credentials` - TrainingPeaks login config
- `Workout` - Individual workout structure
- `WeekData` - Complete week with all workouts

## Future Enhancements

- [ ] Add TrainingPeaks API support (requires API access approval)
- [ ] Support different calendar views (week/month)
- [ ] Auto-detect workout types from description text
- [ ] Handle completed vs planned workouts differently
- [ ] Export back to TrainingPeaks (log completed workouts)
- [ ] Add unit tests with Jest
- [ ] Create helper functions for common parsing tasks

## Need Help?

If you're stuck on DOM selectors, you can:
1. Share a screenshot of the Inspect Element view
2. Use manual import mode as a workaround
3. Check TrainingPeaks API documentation (requires commercial approval)

## TypeScript Benefits

Using TypeScript gives you:
- ✅ Full type safety and autocomplete
- ✅ Better IDE support
- ✅ Catch errors before runtime
- ✅ Modern JavaScript features (async/await, modules)
- ✅ Easy debugging with source maps
