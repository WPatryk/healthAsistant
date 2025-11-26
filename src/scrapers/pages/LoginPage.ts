import { Page, Locator } from 'playwright';

/**
 * Page Object for TrainingPeaks Login Page
 *
 * Handles all login-related interactions and element locators
 */
export class LoginPage {
  readonly page: Page;

  // Locators
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly cookieConsentButton: Locator;
  readonly athleteName: Locator;

  constructor(page: Page) {
    this.page = page;

    // Define all locators for login page
    this.usernameInput = page.locator('input[id="Username"]');
    this.passwordInput = page.locator('input[id="Password"]');
    this.loginButton = page.locator('button[id="btnSubmit"]');

    // Cookie consent banner - "Accept All" button
    this.cookieConsentButton = page.locator('button:has-text("Accept All")');

    // Athlete name indicator (appears after successful login)
    this.athleteName = page.locator('div[class="trainingPeaksAthleteHomeHeader"]');
  }

  /**
   * Check if currently on login page
   * Waits briefly to see if login form appears
   */
  async isLoginPage(): Promise<boolean> {
    try {
      // Check if login form is visible (wait briefly for it to appear)
      await this.usernameInput.waitFor({ state: 'visible', timeout: 3000 });
      return true;
    } catch {
      // Login form not found - either already logged in or different page
      return false;
    }
  }

  /**
   * Handle cookie consent banner if present
   * Should be called before any form interaction
   */
  async handleCookieConsent(): Promise<void> {
    try {
      // Quick check for cookie banner - don't wait long
      await this.cookieConsentButton.waitFor({ state: 'visible', timeout: 2000 });
      await this.cookieConsentButton.click();
      console.log('Cookie consent accepted');
    } catch (error) {
      // Banner not present or already accepted - this is fine
      console.log('No cookie consent banner (already accepted)');
    }
  }

  /**
   * Perform login action
   * Waits for athlete name to appear as confirmation of successful login
   */
  async login(username: string, password: string): Promise<void> {
    // Handle cookie consent first
    await this.handleCookieConsent();

    console.log('Logging in...');
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();

    // Wait for athlete name element to appear - confirms successful login
    await this.athleteName.waitFor({ state: 'visible', timeout: 30000 });
    console.log('✓ Login successful');
  }
}
