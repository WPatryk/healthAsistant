#!/usr/bin/env node
/**
 * TrainingPeaks Workout Scraper
 *
 * Automatically logs into TrainingPeaks and scrapes weekly workout data.
 */

import { chromium, Page, Browser, BrowserContext } from 'playwright';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Project paths
const PROJECT_ROOT = resolve(__dirname, '../..');
const CONFIG_FILE = resolve(PROJECT_ROOT, 'config/trainingpeaks.json');
const DATA_DIR = resolve(PROJECT_ROOT, 'data/training/plans');

interface Credentials {
  username: string;
  password: string;
  base_url: string;
  calendar_url: string;
}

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
 * Load TrainingPeaks credentials from config file
 */
function loadCredentials(): Credentials {
  console.log(`Looking for credentials at: ${CONFIG_FILE}`);

  if (!existsSync(CONFIG_FILE)) {
    console.error('\n' + '='.repeat(70));
    console.error('ERROR: Credentials file not found!');
    console.error('='.repeat(70));
    console.error(`\nExpected location: ${CONFIG_FILE}`);
    console.error('\nPlease follow these steps:');
    console.error('1. Copy the template:');
    console.error('   cp config/trainingpeaks.json.template config/trainingpeaks.json');
    console.error('\n2. Edit config/trainingpeaks.json with your TrainingPeaks credentials');
    console.error('\n3. Run this command again');
    console.error('='.repeat(70) + '\n');
    process.exit(1);
  }

  const data = readFileSync(CONFIG_FILE, 'utf-8');
  return JSON.parse(data);
}

/**
 * Parse date string in various formats
 */
function parseDate(dateStr: string): Date {
  const formats = [
    // YYYY-MM-DD
    /^(\d{4})-(\d{2})-(\d{2})$/,
    // MM/DD/YYYY
    /^(\d{2})\/(\d{2})\/(\d{4})$/,
    // DD/MM/YYYY
    /^(\d{2})\/(\d{2})\/(\d{4})$/,
  ];

  // Try YYYY-MM-DD first
  const match1 = dateStr.match(formats[0]);
  if (match1) {
    return new Date(parseInt(match1[1]), parseInt(match1[2]) - 1, parseInt(match1[3]));
  }

  // Try other formats...
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    return date;
  }

  throw new Error(`Could not parse date: ${dateStr}`);
}

/**
 * Get all 7 days of the week starting from given date
 */
function getWeekDates(weekStartDate: string): Date[] {
  const start = parseDate(weekStartDate);
  const dates: Date[] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    dates.push(date);
  }

  return dates;
}

/**
 * Format date as YYYY-MM-DD
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Scrape TrainingPeaks for the specified week
 */
async function scrapeTrainingPeaks(
  weekStartDate: string,
  headless: boolean = true
): Promise<WeekData | null> {
  const creds = loadCredentials();
  const weekDates = getWeekDates(weekStartDate);
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  let browser: Browser | null = null;
  let context: BrowserContext | null = null;
  let page: Page | null = null;

  try {
    console.log('Launching browser...');
    browser = await chromium.launch({ headless });

    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });

    page = await context.newPage();

    // Navigate to TrainingPeaks
    console.log(`Navigating to ${creds.base_url}...`);
    await page.goto(creds.base_url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Check if login is needed
    const needsLogin = page.url().toLowerCase().includes('login') ||
                      await page.locator('input[type="email"], input[name="username"]').count() > 0;

    if (needsLogin) {
      console.log('Logging in...');

      // Fill username
      await page.fill('input[type="email"], input[name="username"]', creds.username);
      await page.waitForTimeout(1000);

      // Fill password
      await page.fill('input[type="password"], input[name="password"]', creds.password);
      await page.waitForTimeout(1000);

      // Click login button
      await page.click('button[type="submit"], input[type="submit"], button:has-text("Log In")');

      // Wait for navigation after login
      console.log('Waiting for login to complete...');
      await page.waitForLoadState('networkidle', { timeout: 30000 });
      await page.waitForTimeout(3000);
    }

    // Navigate to calendar
    console.log('Navigating to calendar...');
    const calendarUrl = creds.calendar_url || 'https://home.trainingpeaks.com/athlete/calendar';
    await page.goto(calendarUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Scrape workouts
    console.log(`Finding workouts for week starting ${weekStartDate}...`);

    const workouts: Workout[] = [];

    for (let i = 0; i < weekDates.length; i++) {
      const date = weekDates[i];
      const dayName = dayNames[i];
      const dateStr = formatDate(date);

      console.log(`  Checking ${dayName} (${dateStr})...`);

      // Try to find workouts for this day
      // NOTE: These selectors are generic and will need to be adjusted
      // based on actual TrainingPeaks DOM structure

      // Example selectors (commented out until DOM inspection is done):
      // const daySelector = `[data-date="${dateStr}"], [data-day="${dateStr}"]`;
      // const dayElement = page.locator(daySelector).first();

      // For now, create a placeholder structure
      // This will need to be filled in after inspecting the actual TrainingPeaks DOM
      workouts.push({
        day: dayName,
        date: dateStr,
        // These fields will be populated by actual scraping:
        // discipline: 'Swim' | 'Bike' | 'Run' | 'Strength' | 'Rest',
        // type: 'Easy' | 'Endurance' | 'Tempo' | 'Intervals' | etc,
        // duration_minutes: number,
        // description: string,
        // intensity: string,
        // zones: string | null,
        // trainer_notes: string | null
      });
    }

    // IMPORTANT: The actual scraping logic depends on TrainingPeaks' DOM structure
    // You'll need to inspect the page and update the selectors

    console.log('\n' + '='.repeat(60));
    console.log('NOTE: Automatic scraping requires TrainingPeaks DOM inspection');
    console.log('='.repeat(60));
    console.log('\nFor now, please:');
    console.log('1. Review the browser window (run with --no-headless to see it)');
    console.log('2. Manually inspect the calendar structure');
    console.log('3. Update the scraping selectors in this script');
    console.log('\nAlternative: Copy-paste workouts manually using /import-trainer-plan');

    // Take screenshot for debugging
    const screenshotPath = resolve(PROJECT_ROOT, 'trainingpeaks_calendar.png');
    await page.screenshot({ path: screenshotPath });
    console.log(`\nScreenshot saved to: ${screenshotPath}`);

    return {
      source: 'Real Coach via TrainingPeaks',
      week_start_date: weekStartDate,
      week_end_date: formatDate(weekDates[weekDates.length - 1]),
      workouts,
      note: 'Automatic scraping requires DOM inspection - see script for details'
    };

  } catch (error) {
    console.error('ERROR:', error);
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

  const filename = resolve(DATA_DIR, `trainer-plan-${weekStartDate}.json`);

  writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log(`\nWorkout data saved to: ${filename}`);

  return filename;
}

/**
 * Main entry point
 */
async function main() {
  try {
    const args = process.argv.slice(2);

    if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
      console.log('Usage: npm run scrape <week_start_date> [options]');
      console.log('   or: node scripts/scrapers/trainingpeaks-scraper.js <week_start_date> [options]');
      console.log('\nExample: npm run scrape 2025-11-18');
      console.log('\nweek_start_date should be a Monday in format YYYY-MM-DD');
      console.log('\nOptions:');
      console.log('  --headless        Run browser in background (default)');
      console.log('  --no-headless     Show browser window (useful for debugging)');
      process.exit(args.includes('--help') ? 0 : 1);
    }

    const weekStartDate = args[0];
    const headless = !args.includes('--no-headless');

    console.log(`Scraping TrainingPeaks for week starting: ${weekStartDate}`);
    console.log(`Headless mode: ${headless}\n`);

    const data = await scrapeTrainingPeaks(weekStartDate, headless);

    if (data) {
      saveWorkoutData(data, weekStartDate);
      console.log('\n✓ Done!');
    } else {
      console.log('\n✗ Scraping failed');
      process.exit(1);
    }
  } catch (error) {
    console.error('\n' + '='.repeat(70));
    console.error('FATAL ERROR:');
    console.error('='.repeat(70));
    console.error(error);
    console.error('='.repeat(70) + '\n');
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error('\nUnhandled error:');
    console.error(error);
    process.exit(1);
  });
}

export { scrapeTrainingPeaks, loadCredentials, getWeekDates, formatDate };
