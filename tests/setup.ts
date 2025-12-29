#!/usr/bin/env node
/**
 * Simple test script to verify setup
 */

console.log('Test script starting...');
console.log('Node version:', process.version);
console.log('Current directory:', process.cwd());
console.log('Script location:', import.meta.url);

// Test 1: Check if file reading works
import { existsSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = resolve(__dirname, '..');

console.log('\nProject root:', PROJECT_ROOT);

const credFile = resolve(PROJECT_ROOT, 'config/trainingpeaks.json');
console.log('Checking for credentials at:', credFile);
console.log('Credentials file exists:', existsSync(credFile));

if (existsSync(credFile)) {
  try {
    const data = readFileSync(credFile, 'utf-8');
    const creds = JSON.parse(data) as { username?: string; base_url?: string };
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
