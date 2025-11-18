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

  constructor(page: Page) {
    this.page = page;

    // Define all locators for login page
    this.usernameInput = page.locator('input[type="email"], input[name="username"]');
    this.passwordInput = page.locator('input[type="password"], input[name="password"]');
    this.loginButton = page.locator('button[type="submit"], input[type="submit"], button:has-text("Log In")');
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
   * Perform login action
   */
  async login(username: string, password: string): Promise<void> {
    console.log('Filling username...');
    await this.usernameInput.fill(username);
    await this.page.waitForTimeout(1000);

    console.log('Filling password...');
    await this.passwordInput.fill(password);
    await this.page.waitForTimeout(1000);

    console.log('Clicking login button...');
    await this.loginButton.click();

    console.log('Waiting for navigation after login...');
    await this.page.waitForLoadState('networkidle', { timeout: 30000 });
    await this.page.waitForTimeout(3000);
  }
}
