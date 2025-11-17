#!/usr/bin/env node
/**
 * TrainingPeaks DOM Inspector
 *
 * Opens TrainingPeaks in a browser and keeps it open for manual inspection.
 * Use this to find the correct CSS selectors for workout elements.
 */

import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import * as readline from 'readline';

// Get __dirname equivalent in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Project paths
const PROJECT_ROOT = resolve(__dirname, '../..');
const CONFIG_FILE = resolve(PROJECT_ROOT, 'config/trainingpeaks.json');

interface Credentials {
  username: string;
  password: string;
  base_url: string;
  calendar_url: string;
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
 * Open TrainingPeaks and keep browser open for inspection
 */
async function inspectTrainingPeaks() {
  const creds = loadCredentials();

  let browser: Browser | null = null;
  let context: BrowserContext | null = null;
  let page: Page | null = null;

  try {
    console.log('Launching browser...');
    console.log('\nInstructions:');
    console.log('1. Browser will open and log you into TrainingPeaks');
    console.log('2. Navigate to your calendar if not already there');
    console.log('3. Right-click on workout elements and choose \'Inspect\'');
    console.log('4. Note down the CSS selectors/classes used for:');
    console.log('   - Calendar day containers');
    console.log('   - Workout titles');
    console.log('   - Workout descriptions');
    console.log('   - Workout duration/details');
    console.log('5. Press Enter in this terminal when done\n');

    browser = await chromium.launch({ headless: false }); // Non-headless for inspection

    context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });

    page = await context.newPage();

    // Navigate to TrainingPeaks
    console.log(`Navigating to ${creds.base_url}...`);
    await page.goto(creds.base_url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Login if needed
    const needsLogin = page.url().toLowerCase().includes('login') ||
                      await page.locator('input[type="email"], input[name="username"]').count() > 0;

    if (needsLogin) {
      console.log('Logging in...');

      await page.fill('input[type="email"], input[name="username"]', creds.username);
      await page.waitForTimeout(1000);

      await page.fill('input[type="password"], input[name="password"]', creds.password);
      await page.waitForTimeout(1000);

      await page.click('button[type="submit"], input[type="submit"], button:has-text("Log In")');

      console.log('Waiting for login to complete...');
      await page.waitForLoadState('networkidle', { timeout: 30000 });
      await page.waitForTimeout(3000);
    }

    // Navigate to calendar
    console.log('Navigating to calendar...');
    const calendarUrl = creds.calendar_url || 'https://home.trainingpeaks.com/athlete/calendar';
    await page.goto(calendarUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    console.log('\n' + '='.repeat(60));
    console.log('Browser is now open. Inspect the DOM and note the selectors.');
    console.log('Press Enter to close browser.');
    console.log('='.repeat(60) + '\n');

    // Wait for user to press Enter
    await waitForEnter();

    console.log('\nClosing browser...');

  } catch (error) {
    console.error('ERROR:', error);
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
      output: process.stdout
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
async function main() {
  try {
    console.log('Starting TrainingPeaks inspector...\n');
    await inspectTrainingPeaks();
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

export { inspectTrainingPeaks };
