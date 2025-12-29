#!/usr/bin/env node
/**
 * TrainingPeaks DOM Inspector
 *
 * Opens TrainingPeaks in a browser and keeps it open for manual inspection.
 * Use this to find the correct CSS selectors for workout elements.
 */

import { chromium, Browser, BrowserContext } from 'playwright';
import * as readline from 'readline';
import { LoginPage, CalendarPage } from './pages/index.js';
import { loadTrainingPeaksCredentials } from '../utils/credentials.js';

/**
 * Open TrainingPeaks and keep browser open for inspection
 */
async function inspectTrainingPeaks() {
  const creds = loadTrainingPeaksCredentials();

  let browser: Browser | null = null;

  try {
    console.log('Launching browser...');
    console.log('\nInstructions:');
    console.log('1. Browser will open and log you into TrainingPeaks');
    console.log('2. Navigate to your calendar if not already there');
    console.log("3. Right-click on workout elements and choose 'Inspect'");
    console.log('4. Note down the CSS selectors/classes used for:');
    console.log('   - Calendar day containers (usually [data-date="YYYY-MM-DD"])');
    console.log('   - Workout cards within a day (.workout-card, .planned-workout)');
    console.log('   - Workout title (.workout-title, .title, h3)');
    console.log('   - Workout description (.workout-description, .notes)');
    console.log('   - Duration/time (.duration, .workout-time)');
    console.log('   - Discipline (.discipline, .workout-type)');
    console.log('5. Update selectors in scripts/scrapers/pages/CalendarPage.ts');
    console.log('6. Press Enter in this terminal when done\n');

    browser = await chromium.launch({ headless: false });
    const context: BrowserContext = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    });

    const page = await context.newPage();

    // Navigate to TrainingPeaks
    console.log(`Navigating to ${creds.base_url}...`);
    await page.goto(creds.base_url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Use LoginPage for login
    const loginPage = new LoginPage(page);

    if (await loginPage.isLoginPage()) {
      console.log('Login page detected. Logging in...');
      await loginPage.login(creds.username, creds.password);
      console.log('✓ Login successful');
    } else {
      console.log('Already logged in or no login required');
    }

    // Use CalendarPage to navigate
    const calendarPage = new CalendarPage(page);
    await calendarPage.navigate(creds.calendar_url);

    console.log('✓ Navigated to calendar');

    // Check if calendar loaded
    if (await calendarPage.isCalendarVisible()) {
      console.log('✓ Calendar is visible');

      // Try to get current week range
      const weekRange = await calendarPage.getCurrentWeekRange();
      if (weekRange) {
        console.log(`Current week range: ${weekRange}`);
      }
    } else {
      console.log('⚠ Calendar container not found with current selector');
      console.log('   Update CalendarPage.calendarContainer selector');
    }

    console.log('\n' + '='.repeat(70));
    console.log('BROWSER IS NOW OPEN FOR INSPECTION');
    console.log('='.repeat(70));
    console.log('\nInspect the page and update selectors in:');
    console.log('  scripts/scrapers/pages/CalendarPage.ts');
    console.log('  scripts/scrapers/pages/LoginPage.ts (if needed)');
    console.log('\nPress Enter to close browser and exit.');
    console.log('='.repeat(70) + '\n');

    // Wait for user to press Enter
    await waitForEnter();

    console.log('\nClosing browser...');
  } catch (error) {
    console.error('ERROR:', error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }

  console.log('Done!');
}

/**
 * Wait for user to press Enter
 */
function waitForEnter(): Promise<void> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question('', () => {
      rl.close();
      resolve();
    });
  });
}

/**
 * Main entry point
 */
console.log('Starting TrainingPeaks inspector...\n');

try {
  await inspectTrainingPeaks();
} catch (error) {
  console.error('\n' + '='.repeat(70));
  console.error('FATAL ERROR:');
  console.error('='.repeat(70));
  console.error(error);
  console.error('='.repeat(70) + '\n');
  process.exit(1);
}

export { inspectTrainingPeaks };
