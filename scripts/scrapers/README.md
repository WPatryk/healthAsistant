# TrainingPeaks Automated Scraper

Automatically import weekly training plans from TrainingPeaks.

## Quick Start

### 1. Setup Credentials (First Time Only)

```bash
cd /home/user/healthAsistant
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

### 2. Test Login

```bash
python3 scripts/scrapers/inspect_trainingpeaks.py
```

This will:
- Open a browser window
- Log you into TrainingPeaks
- Navigate to your calendar
- Keep browser open for inspection

Press Ctrl+C when done.

### 3. Inspect DOM Structure (IMPORTANT)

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

### 4. Update Scraper with Selectors

Edit `scripts/scrapers/trainingpeaks_scraper.py`:

Find the section marked `# IMPORTANT: The actual scraping logic...` (around line 80)

Replace the placeholder logic with actual DOM scraping:

```python
# Example (adjust based on actual TrainingPeaks DOM):
for date, day_name in zip(week_dates, day_names):
    date_str = date.strftime('%Y-%m-%d')

    # Find the day container
    day_element = page.locator(f'[data-date="{date_str}"]').first

    if not day_element.is_visible():
        continue

    # Find all workouts in this day
    workout_elements = day_element.locator('.workout-card').all()

    day_workouts = []
    for workout_elem in workout_elements:
        # Extract workout details
        title = workout_elem.locator('.workout-title').inner_text()
        description = workout_elem.locator('.workout-description').inner_text()
        duration_text = workout_elem.locator('.duration').inner_text()

        # Parse duration (e.g., "1:30" -> 90 minutes)
        # ... your parsing logic ...

        day_workouts.append({
            'discipline': parse_discipline(title),
            'type': parse_type(description),
            'duration_minutes': duration_minutes,
            'description': description,
            # ... other fields ...
        })

    workouts.append({
        'day': day_name,
        'date': date_str,
        'workouts': day_workouts
    })
```

### 5. Run the Scraper

```bash
python3 scripts/scrapers/trainingpeaks_scraper.py 2025-11-18
```

Replace `2025-11-18` with the Monday of the week you want to import.

**Options:**
- `--headless` or `-h`: Run browser in background (no window)
- Without flags: Shows browser window (useful for debugging)

### 6. Use from Claude

Once configured, use the `/import-trainer-plan` command in Claude:

```
/import-trainer-plan
```

Choose "Automatic" mode and provide the week start date.

## Files

- **trainingpeaks_scraper.py**: Main scraper script
- **inspect_trainingpeaks.py**: Helper to inspect DOM structure
- **../../config/trainingpeaks.json**: Credentials (gitignored)
- **../../data/training/plans/trainer-plan-*.json**: Output files

## Troubleshooting

### Login Fails
- Check credentials in `config/trainingpeaks.json`
- Run inspector to verify: `python3 inspect_trainingpeaks.py`
- TrainingPeaks may require 2FA - you'll need to handle this manually in browser

### No Workouts Scraped
- TrainingPeaks DOM structure likely changed
- Run inspector and update selectors in `trainingpeaks_scraper.py`
- Check browser screenshot: `trainingpeaks_calendar.png`

### Import Errors
- Make sure week_start_date is a Monday in format YYYY-MM-DD
- Check Python and Playwright are installed
- Try manual import as fallback

## Current Status

⚠️ **Scraper Template**: The scraper currently logs in and navigates to the calendar but uses placeholder logic for extracting workouts. You need to:

1. Run the inspector
2. Identify the correct CSS selectors for your TrainingPeaks calendar
3. Update the scraping logic in `trainingpeaks_scraper.py`

This is necessary because TrainingPeaks' DOM structure varies by account type and updates frequently.

## Alternative: Manual Import

If automatic scraping is too complex, you can always use manual import:

1. Open TrainingPeaks in your browser
2. Copy your weekly workouts
3. Run `/import-trainer-plan` in Claude
4. Choose "Manual" mode
5. Paste the workouts

## Future Enhancements

- [ ] Add TrainingPeaks API support (requires API access approval)
- [ ] Support different calendar views (week/month)
- [ ] Auto-detect workout types from description text
- [ ] Handle completed vs planned workouts differently
- [ ] Export back to TrainingPeaks (log completed workouts)

## Need Help?

If you're stuck on DOM selectors, you can:
1. Share a screenshot of the Inspect Element view
2. Use manual import mode as a workaround
3. Check TrainingPeaks API documentation (requires commercial approval)
