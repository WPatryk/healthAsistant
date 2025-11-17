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

### 6. Update Scraper with Selectors

Edit `scripts/scrapers/trainingpeaks-scraper.ts`:

Find the section marked `// IMPORTANT: The actual scraping logic...` (around line 150)

Replace the placeholder logic with actual DOM scraping:

```typescript
// Example (adjust based on actual TrainingPeaks DOM):
for (let i = 0; i < weekDates.length; i++) {
  const date = weekDates[i];
  const dayName = dayNames[i];
  const dateStr = formatDate(date);

  // Find the day container
  const dayElement = page.locator(`[data-date="${dateStr}"]`).first();

  if (!(await dayElement.isVisible())) {
    continue;
  }

  // Find all workouts in this day
  const workoutElements = await dayElement.locator('.workout-card').all();

  for (const workoutElem of workoutElements) {
    // Extract workout details
    const title = await workoutElem.locator('.workout-title').innerText();
    const description = await workoutElem.locator('.workout-description').innerText();
    const durationText = await workoutElem.locator('.duration').innerText();

    // Parse duration (e.g., "1:30" -> 90 minutes)
    const durationMinutes = parseDuration(durationText);

    workouts.push({
      day: dayName,
      date: dateStr,
      discipline: parseDiscipline(title),
      type: parseType(description),
      duration_minutes: durationMinutes,
      description: description,
      // ... other fields ...
    });
  }
}
```

### 7. Run the Scraper

```bash
npm run scrape 2025-11-18
```

Replace `2025-11-18` with the Monday of the week you want to import.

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
- Run inspector and update selectors in `trainingpeaks-scraper.ts`
- Check browser screenshot: `trainingpeaks_calendar.png`

### TypeScript Errors
- Make sure dependencies are installed: `npm install`
- Check TypeScript version: `npx tsc --version`
- Run type check: `npm run type-check`

### Playwright Errors
- Install browsers: `npx playwright install chromium`
- Check Playwright version: `npx playwright --version`

### Import Errors
- Make sure week_start_date is a Monday in format YYYY-MM-DD
- Check that Node.js is installed: `node --version` (need v18+)
- Try manual import as fallback

## Current Status

⚠️ **Scraper Template**: The scraper currently logs in and navigates to the calendar but uses placeholder logic for extracting workouts. You need to:

1. Run the inspector: `npm run inspect`
2. Identify the correct CSS selectors for your TrainingPeaks calendar
3. Update the scraping logic in `trainingpeaks-scraper.ts`

This is necessary because TrainingPeaks' DOM structure varies by account type and updates frequently.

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
├── trainingpeaks-scraper.ts   # Main scraper
├── inspect-trainingpeaks.ts   # DOM inspector
└── README.md                   # This file

config/
├── trainingpeaks.json          # Credentials (gitignored)
└── trainingpeaks.json.template # Template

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
