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
    this.usernameInput = page.locator('input[type="email"], input[name="username"]');
    this.passwordInput = page.locator('input[type="password"], input[name="password"]');
    this.loginButton = page.locator('button[type="submit"], input[type="submit"], button:has-text("Log In")');

    // Cookie consent banner
    // TODO: Update with actual selector after inspecting TrainingPeaks
    this.cookieConsentButton = page.locator('button:has-text("Accept"), button:has-text("Accept Cookies"), #onetrust-accept-btn-handler, .cookie-accept');

    // Athlete name indicator (appears after successful login)
    // TODO: Update with actual selector after inspecting TrainingPeaks
    this.athleteName = page.locator('[data-testid="athlete-name"], .athlete-name, .user-name');
  }

  /**
   * Check if currently on login page
   */
  async isLoginPage(): Promise<boolean> {
    const url = this.page.url().toLowerCase();
    const hasLoginForm = await this.usernameInput.count() > 0;
    return url.includes('login') || hasLoginForm;
  }

  /**
   * Handle cookie consent banner if present
   * Should be called before any form interaction
   */
  async handleCookieConsent(): Promise<void> {
    try {
      console.log('Checking for cookie consent banner...');
      // Wait a short time to see if banner appears
      await this.cookieConsentButton.waitFor({ state: 'visible', timeout: 5000 });

      console.log('Cookie consent banner found, accepting...');
      await this.cookieConsentButton.click();

      // Wait for banner to disappear
      await this.cookieConsentButton.waitFor({ state: 'hidden', timeout: 3000 });
      console.log('Cookie consent accepted');
    } catch (error) {
      // Banner not present or already accepted - this is fine
      console.log('No cookie consent banner found (already accepted or not present)');
    }
  }

  /**
   * Perform login action
   * Waits for athlete name to appear as confirmation of successful login
   */
  async login(username: string, password: string): Promise<void> {
    // Handle cookie consent first
    await this.handleCookieConsent();

    console.log('Filling username...');
    await this.usernameInput.fill(username);
    await this.page.waitForTimeout(1000);

    console.log('Filling password...');
    await this.passwordInput.fill(password);
    await this.page.waitForTimeout(1000);

    console.log('Clicking login button...');
    await this.loginButton.click();

    console.log('Waiting for successful login (athlete name to appear)...');
    // Wait for athlete name element to appear - better than networkidle
    await this.athleteName.waitFor({ state: 'visible', timeout: 30000 });
    console.log('Login successful - athlete name detected');
  }
}
