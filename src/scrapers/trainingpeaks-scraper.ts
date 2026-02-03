#!/usr/bin/env node
/**
 * TrainingPeaks Workout Scraper
 *
 * Automatically logs into TrainingPeaks and scrapes weekly workout data.
 * Uses Page Object Model for maintainability.
 */

import { chromium, Browser, BrowserContext } from 'playwright';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve } from 'path';
import { LoginPage, CalendarPage, type WorkoutElement } from './pages/index.js';
import { PATHS } from '../utils/config.js';
import { loadTrainingPeaksCredentials } from '../utils/credentials.js';
import { formatDate, getWeekDates, parseDuration } from '../utils/date-helpers.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger({ module: 'trainingpeaks-scraper' });

interface Workout {
  day: string;
  date: string;
  discipline?: string;
  type?: string;
  duration_minutes?: number;
  description?: string;
  intensity?: string;
  zones?: string | null;
  trainer_notes?: string | null;
}

interface WeekData {
  source: string;
  week_start_date: string;
  week_end_date: string;
  workouts: Workout[];
  note?: string;
}

/**
 * Infer sport discipline from workout title and description
 * Uses keywords to detect the sport when TrainingPeaks doesn't expose it directly
 */
function inferDiscipline(title: string, description: string): string {
  const content = `${title} ${description}`.toLowerCase();
  const titleLower = title.toLowerCase();

  // Swimming indicators - CHECK FIRST (most specific)
  // Check for swimming-specific patterns
  if (
    content.includes('swim') ||
    content.includes('lap swimming') ||
    content.includes('pool') ||
    content.includes('pływa') || // Polish: swim/swimming (catches pływanie, pływa, etc.)
    content.includes('kraulem') || // Polish: freestyle
    content.includes('grzbietem') || // Polish: backstroke
    content.includes('motylem') || // Polish: butterfly
    content.includes('żabka') || // Polish: breaststroke
    titleLower.includes('nn') || // Swimming notation: Normal/Natural
    titleLower.includes('rr') || // Swimming notation: Reverse/Recovery
    (content.match(/\d+x\d+m?/) && content.includes('kr')) || // Pattern: 16x100m kr (swimming intervals)
    (content.includes('100m') && content.includes('p.')) // Polish swim notation with pause
  ) {
    return 'Swim';
  }

  // Cycling indicators - CHECK SECOND (before generic 'w' for watts)
  if (
    content.includes('bike') ||
    content.includes('cycling') ||
    content.includes('rower') || // Polish: bike
    content.includes('watts') ||
    content.match(/\d+w\b/) || // Pattern: 180w (with word boundary to avoid false matches)
    content.includes('over-unders') ||
    content.includes('indoor cycling') ||
    content.includes('zwift') ||
    content.includes('trainer')
  ) {
    return 'Bike';
  }

  // Running indicators - CHECK THIRD (more generic terms)
  if (
    content.includes('running') ||
    content.includes('bieganie') || // Polish: running
    content.includes('bieg') || // Polish: run
    titleLower.includes('run') || // Only check title for 'run' to avoid matching 'trunk' in descriptions
    content.includes('las bielański') || // Polish: specific running location
    content.includes('spokojnie') || // Polish: easy/calm (typically easy runs)
    content.includes('jogging') ||
    (content.includes('tempo') && !content.includes('swim')) // tempo run (but not swim tempo)
  ) {
    return 'Run';
  }

  // Strength/Gym indicators
  if (
    content.includes('siłownia') || // Polish: gym
    content.includes('siła') || // Polish: strength
    content.includes('strength') ||
    content.includes('weight training') ||
    content.includes('weights') ||
    content.includes('gym') ||
    content.includes('lifting')
  ) {
    return 'Strength';
  }

  // Other indicators
  if (content.includes('breathing') || content.includes('oddychanie')) {
    return 'Breathing';
  }

  // Default to Other if can't determine
  return 'Other';
}

/**
 * Convert WorkoutElement from page to Workout format for storage
 */
function convertToWorkout(
  dayName: string,
  dateStr: string,
  workoutElement: WorkoutElement
): Workout {
  const fullDescription =
    workoutElement.title + (workoutElement.description ? '\n' + workoutElement.description : '');

  // Try to use discipline from page, otherwise infer from content
  const discipline =
    workoutElement.discipline ||
    inferDiscipline(workoutElement.title, workoutElement.description || '');

  return {
    day: dayName,
    date: dateStr,
    description: fullDescription,
    duration_minutes: parseDuration(workoutElement.duration),
    discipline,
    trainer_notes: workoutElement.coachComments || null,
  };
}

/**
 * Scrape TrainingPeaks for the specified week using Page Objects
 */
async function scrapeTrainingPeaks(
  weekStartDate: string,
  headless: boolean = true
): Promise<WeekData | null> {
  const creds = loadTrainingPeaksCredentials();
  const weekDates = getWeekDates(weekStartDate);
  const actualMonday = formatDate(weekDates[0]);
  const actualSunday = formatDate(weekDates[6]);
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  log.info('Starting TrainingPeaks scrape', { weekStart: actualMonday, weekEnd: actualSunday });
  console.log(`\nScraping training week: ${actualMonday} to ${actualSunday}`);
  console.log(`(Week containing the date: ${weekStartDate})\n`);

  let browser: Browser | null = null;

  try {
    log.debug('Launching browser', { headless });
    console.log('Launching browser...');
    browser = await chromium.launch({ headless });

    const context: BrowserContext = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    });

    const page = await context.newPage();

    // Navigate to TrainingPeaks
    console.log(`Navigating to ${creds.base_url}...`);
    await page.goto(creds.base_url, { waitUntil: 'domcontentloaded' });

    // Use LoginPage for authentication
    const loginPage = new LoginPage(page);

    if (await loginPage.isLoginPage()) {
      log.info('Login required, authenticating');
      console.log('Login required. Authenticating...');
      await loginPage.login(creds.username, creds.password);
      log.info('Login successful');
      console.log('✓ Login successful');
    } else {
      log.debug('Already logged in, skipping authentication');
      console.log('Already logged in');
    }

    // Use CalendarPage for navigation and scraping
    const calendarPage = new CalendarPage(page);
    await calendarPage.navigate(creds.calendar_url);

    console.log('✓ Calendar loaded');

    // Navigate to the specific week we want to scrape
    await calendarPage.navigateToWeek(actualMonday);

    // Scrape workouts using Page Object methods
    console.log(`\nFinding workouts for week starting ${weekStartDate}...`);

    const workouts: Workout[] = [];

    for (let i = 0; i < weekDates.length; i++) {
      const date = weekDates[i];
      const dayName = dayNames[i];
      const dateStr = formatDate(date);

      console.log(`  Checking ${dayName} (${dateStr})...`);

      // Get workouts for this day using CalendarPage
      const dayWorkouts = await calendarPage.getWorkoutsForDay(dateStr);

      if (dayWorkouts.length === 0) {
        // No workouts found, add placeholder
        workouts.push({
          day: dayName,
          date: dateStr,
        });
      } else {
        // Extract data from each workout
        for (const workoutLocator of dayWorkouts) {
          const workoutData = await calendarPage.extractWorkoutData(workoutLocator);

          if (workoutData) {
            const workout = convertToWorkout(dayName, dateStr, workoutData);
            workouts.push(workout);
            log.debug('Found workout', {
              day: dayName,
              discipline: workout.discipline,
              title: workoutData.title,
            });
            console.log(`    Found: ${workout.discipline || 'Other'} - ${workoutData.title}`);
          }
        }
      }
    }

    // Take screenshot for debugging
    if (!existsSync(PATHS.SCREENSHOTS_DIR)) {
      mkdirSync(PATHS.SCREENSHOTS_DIR, { recursive: true });
    }
    const screenshotPath = resolve(PATHS.SCREENSHOTS_DIR, `trainingpeaks-${actualMonday}.png`);
    await calendarPage.takeScreenshot(screenshotPath);

    console.log('\n' + '='.repeat(60));
    console.log('NOTE: Scraping complete with current selectors');
    console.log('='.repeat(60));
    console.log('\nIf workouts are missing or incomplete:');
    console.log(`1. Review screenshot: ${screenshotPath}`);
    console.log('2. Run: npm run inspect');
    console.log('3. Update selectors in scripts/scrapers/pages/CalendarPage.ts');
    console.log('='.repeat(60) + '\n');

    return {
      source: 'Real Coach via TrainingPeaks',
      week_start_date: actualMonday,
      week_end_date: actualSunday,
      workouts,
      note: 'Scraped using Page Object Model - update selectors in CalendarPage.ts if needed',
    };
  } catch (error) {
    log.error('Scraping failed', { error: error instanceof Error ? error.message : String(error) });
    console.error('ERROR during scraping:', error);
    return null;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Save workout data to JSON file
 */
function saveWorkoutData(data: WeekData, weekStartDate: string): string | null {
  if (!data) {
    return null;
  }

  // Ensure data directory exists
  if (!existsSync(PATHS.TRAINING_PLANS_DIR)) {
    mkdirSync(PATHS.TRAINING_PLANS_DIR, { recursive: true });
  }

  const filename = resolve(PATHS.TRAINING_PLANS_DIR, `trainer-plan-${weekStartDate}.json`);

  writeFileSync(filename, JSON.stringify(data, null, 2));
  log.info('Workout data saved', { filename, workoutCount: data.workouts.length });
  console.log(`\nWorkout data saved to: ${filename}`);

  return filename;
}

/**
 * Main entry point - only runs when executed directly
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: npm run scrape <date> [options]');
    console.log('   or: node scripts/scrapers/trainingpeaks-scraper.js <date> [options]');
    console.log('\nExample: npm run scrape 2025-11-18');
    console.log('\n<date> can be any date in YYYY-MM-DD format.');
    console.log('The script will automatically find the Monday of that week.');
    console.log('(TrainingPeaks weeks run Monday-Sunday)');
    console.log('\nOptions:');
    console.log('  --headless        Run browser in background (default)');
    console.log('  --no-headless     Show browser window (useful for debugging)');
    process.exit(args.includes('--help') ? 0 : 1);
  }

  const weekStartDate = args[0];
  const headless = !args.includes('--no-headless');

  console.log(`Scraping TrainingPeaks for week containing: ${weekStartDate}`);
  console.log(`Headless mode: ${headless}`);
  console.log(`Using Page Object Model for maintainable scraping`);

  try {
    const data = await scrapeTrainingPeaks(weekStartDate, headless);

    if (data) {
      saveWorkoutData(data, data.week_start_date);
      console.log('\n✓ Done!');
    } else {
      console.log('\n✗ Scraping failed');
      process.exit(1);
    }
  } catch (error) {
    log.error('Fatal error in scraper', {
      error: error instanceof Error ? error.message : String(error),
    });
    console.error('\n' + '='.repeat(70));
    console.error('FATAL ERROR:');
    console.error('='.repeat(70));
    console.error(error);
    console.error('='.repeat(70) + '\n');
    process.exit(1);
  }
}

// Only run if executed directly (not imported)
import { pathToFileURL } from 'url';
const isMainModule = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (isMainModule) {
  void main();
}

export { scrapeTrainingPeaks, inferDiscipline, convertToWorkout };
export type { Workout, WeekData };
