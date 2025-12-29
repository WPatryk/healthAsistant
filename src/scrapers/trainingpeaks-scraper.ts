#!/usr/bin/env node
/**
 * TrainingPeaks Workout Scraper
 *
 * Automatically logs into TrainingPeaks and scrapes weekly workout data.
 * Uses Page Object Model for maintainability.
 */

import { chromium, Browser, BrowserContext } from 'playwright';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { LoginPage, CalendarPage, type WorkoutElement } from './pages/index.js';

// Get __dirname equivalent in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Project paths
const PROJECT_ROOT = resolve(__dirname, '../..');
const CONFIG_FILE = resolve(PROJECT_ROOT, 'config/trainingpeaks.json');
const DATA_DIR = resolve(PROJECT_ROOT, 'data/training/plans');
const SCREENSHOTS_DIR = resolve(PROJECT_ROOT, 'data/screenshots');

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
  return JSON.parse(data) as Credentials;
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
 * Get the Monday of the week for any given date
 * TrainingPeaks weeks run Monday-Sunday
 */
function getMondayOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const diff = day === 0 ? -6 : 1 - day; // If Sunday, go back 6 days; otherwise go back to Monday
  const monday = new Date(date);
  monday.setDate(date.getDate() + diff);
  return monday;
}

/**
 * Get all 7 days of the week starting from given date (auto-adjusts to Monday)
 */
function getWeekDates(weekStartDate: string): Date[] {
  const inputDate = parseDate(weekStartDate);
  const monday = getMondayOfWeek(inputDate);
  const dates: Date[] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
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
 * Convert WorkoutElement from page to Workout format for storage
 */
function convertToWorkout(
  dayName: string,
  dateStr: string,
  workoutElement: WorkoutElement
): Workout {
  // TODO: Parse duration, discipline, type from workout data
  // For now, store what we got from the page
  return {
    day: dayName,
    date: dateStr,
    description:
      workoutElement.title + (workoutElement.description ? '\n' + workoutElement.description : ''),
    duration_minutes: parseDuration(workoutElement.duration),
    discipline: workoutElement.discipline,
    trainer_notes: workoutElement.coachComments || null,
  };
}

/**
 * Parse duration string to minutes
 * Examples: "1:30" -> 90, "45min" -> 45, "1h 30m" -> 90
 */
function parseDuration(durationStr?: string): number | undefined {
  if (!durationStr) return undefined;

  // Try HH:MM format
  const timeMatch = durationStr.match(/(\d+):(\d+)/);
  if (timeMatch) {
    const hours = parseInt(timeMatch[1]);
    const minutes = parseInt(timeMatch[2]);
    return hours * 60 + minutes;
  }

  // Try minutes only
  const minMatch = durationStr.match(/(\d+)\s*min/i);
  if (minMatch) {
    return parseInt(minMatch[1]);
  }

  // Try hours and minutes
  const hourMinMatch = durationStr.match(/(\d+)\s*h(?:our)?s?\s*(\d+)?\s*m(?:in)?/i);
  if (hourMinMatch) {
    const hours = parseInt(hourMinMatch[1]);
    const minutes = hourMinMatch[2] ? parseInt(hourMinMatch[2]) : 0;
    return hours * 60 + minutes;
  }

  return undefined;
}

/**
 * Scrape TrainingPeaks for the specified week using Page Objects
 */
async function scrapeTrainingPeaks(
  weekStartDate: string,
  headless: boolean = true
): Promise<WeekData | null> {
  const creds = loadCredentials();
  const weekDates = getWeekDates(weekStartDate);
  const actualMonday = formatDate(weekDates[0]);
  const actualSunday = formatDate(weekDates[6]);
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  console.log(`\nScraping training week: ${actualMonday} to ${actualSunday}`);
  console.log(`(Week containing the date: ${weekStartDate})\n`);

  let browser: Browser | null = null;

  try {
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
      console.log('Login required. Authenticating...');
      await loginPage.login(creds.username, creds.password);
      console.log('✓ Login successful');
    } else {
      console.log('Already logged in');
    }

    // Use CalendarPage for navigation and scraping
    const calendarPage = new CalendarPage(page);
    await calendarPage.navigate(creds.calendar_url);

    console.log('✓ Calendar loaded');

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
            console.log(`    Found: ${workoutData.title}`);
          }
        }
      }
    }

    // Take screenshot for debugging
    if (!existsSync(SCREENSHOTS_DIR)) {
      mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    }
    const screenshotPath = resolve(SCREENSHOTS_DIR, `trainingpeaks-${actualMonday}.png`);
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
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }

  const filename = resolve(DATA_DIR, `trainer-plan-${weekStartDate}.json`);

  writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log(`\nWorkout data saved to: ${filename}`);

  return filename;
}

/**
 * Main entry point
 */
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
  console.error('\n' + '='.repeat(70));
  console.error('FATAL ERROR:');
  console.error('='.repeat(70));
  console.error(error);
  console.error('='.repeat(70) + '\n');
  process.exit(1);
}

export { scrapeTrainingPeaks, loadCredentials, getWeekDates, formatDate };
