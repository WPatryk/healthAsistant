#!/usr/bin/env node
/**
 * Simple test script to verify setup
 */

console.log('Test script starting...');
console.log('Node version:', process.version);
console.log('Current directory:', process.cwd());
console.log('Script location:', import.meta.url);

// Test 1: Check if credentials loading works
import { PATHS, CONFIG_FILES } from '../src/utils/config.js';
import {
  loadTrainingPeaksCredentials,
  hasTrainingPeaksCredentials,
} from '../src/utils/credentials.js';

console.log('\nProject root:', PATHS.ROOT);
console.log('Checking for credentials at:', CONFIG_FILES.TRAININGPEAKS);
console.log('Credentials available:', hasTrainingPeaksCredentials());

if (hasTrainingPeaksCredentials()) {
  try {
    const creds = loadTrainingPeaksCredentials();
    console.log('✓ Credentials loaded successfully');
    console.log('  Username:', creds.username);
    console.log('  Base URL:', creds.base_url);
  } catch (error) {
    console.error('✗ Error loading credentials:', error);
  }
}

// Test 2: Check Playwright
console.log('\nTesting Playwright...');
try {
  const { chromium } = await import('playwright');
  console.log('✓ Playwright imported successfully');

  console.log('Attempting to launch browser...');
  const browser = await chromium.launch({ headless: false });
  console.log('✓ Browser launched!');

  const page = await browser.newPage();
  await page.goto('https://www.google.com');
  console.log('✓ Navigated to Google');

  await page.waitForTimeout(3000);
  await browser.close();
  console.log('✓ Browser closed');

  console.log('\n✓✓✓ All tests passed! ✓✓✓');
} catch (error) {
  console.error('\n✗ Playwright error:', error);
  console.error('\nPlease run: npx playwright install chromium');
}

console.log('\nTest script complete.');
