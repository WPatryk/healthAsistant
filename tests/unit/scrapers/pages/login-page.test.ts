/**
 * LoginPage Tests
 *
 * Tests for the TrainingPeaks Login Page Object
 */

/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-explicit-any */

import { describe, it, expect, vi } from 'vitest';
import { LoginPage } from '../../../../src/scrapers/pages/LoginPage.js';
import { createMockLocator, createMockPage } from '../../../mocks/playwright-mocks.js';

describe('LoginPage', () => {
  describe('constructor', () => {
    it('creates locators for login elements', () => {
      const mockPage = createMockPage();
      new LoginPage(mockPage);

      expect(mockPage.locator).toHaveBeenCalledWith('input[id="Username"]');
      expect(mockPage.locator).toHaveBeenCalledWith('input[id="Password"]');
      expect(mockPage.locator).toHaveBeenCalledWith('button[id="btnSubmit"]');
      expect(mockPage.locator).toHaveBeenCalledWith('button:has-text("Accept All")');
      expect(mockPage.locator).toHaveBeenCalledWith('div[class="trainingPeaksAthleteHomeHeader"]');
    });
  });

  describe('isLoginPage', () => {
    it('returns true when login form is visible', async () => {
      const mockPage = createMockPage({
        locators: {
          'input[id="Username"]': { isVisible: true, shouldThrow: false },
        },
      });
      const loginPage = new LoginPage(mockPage);

      const result = await loginPage.isLoginPage();

      expect(result).toBe(true);
    });

    it('returns false when login form is not visible', async () => {
      const mockPage = createMockPage({
        locators: {
          'input[id="Username"]': { isVisible: false, shouldThrow: true },
        },
      });
      const loginPage = new LoginPage(mockPage);

      const result = await loginPage.isLoginPage();

      expect(result).toBe(false);
    });

    it('returns false when waitFor times out', async () => {
      const mockPage = createMockPage({
        locators: {
          'input[id="Username"]': { shouldThrow: true, throwMessage: 'Timeout' },
        },
      });
      const loginPage = new LoginPage(mockPage);

      const result = await loginPage.isLoginPage();

      expect(result).toBe(false);
    });
  });

  describe('handleCookieConsent', () => {
    it('clicks accept button when cookie banner is visible', async () => {
      const acceptButton = createMockLocator({ isVisible: true });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector === 'button:has-text("Accept All")') {
          return acceptButton;
        }
        return createMockLocator();
      });

      const loginPage = new LoginPage(mockPage);
      await loginPage.handleCookieConsent();

      expect(acceptButton.waitFor).toHaveBeenCalledWith({ state: 'visible', timeout: 2000 });
      expect(acceptButton.click).toHaveBeenCalled();
    });

    it('does not throw when cookie banner is not present', async () => {
      const mockPage = createMockPage({
        locators: {
          'button:has-text("Accept All")': { shouldThrow: true },
        },
      });
      const loginPage = new LoginPage(mockPage);

      // Should not throw
      await expect(loginPage.handleCookieConsent()).resolves.not.toThrow();
    });
  });

  describe('login', () => {
    it('fills credentials and clicks login button', async () => {
      const usernameInput = createMockLocator();
      const passwordInput = createMockLocator();
      const loginButton = createMockLocator();
      const cookieButton = createMockLocator({ shouldThrow: true }); // No cookie banner
      const athleteName = createMockLocator({ isVisible: true });

      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        switch (selector) {
          case 'input[id="Username"]':
            return usernameInput;
          case 'input[id="Password"]':
            return passwordInput;
          case 'button[id="btnSubmit"]':
            return loginButton;
          case 'button:has-text("Accept All")':
            return cookieButton;
          case 'div[class="trainingPeaksAthleteHomeHeader"]':
            return athleteName;
          default:
            return createMockLocator();
        }
      });

      const loginPage = new LoginPage(mockPage);
      await loginPage.login('testuser', 'testpass');

      expect(usernameInput.fill).toHaveBeenCalledWith('testuser');
      expect(passwordInput.fill).toHaveBeenCalledWith('testpass');
      expect(loginButton.click).toHaveBeenCalled();
      expect(athleteName.waitFor).toHaveBeenCalledWith({ state: 'visible', timeout: 30000 });
    });

    it('handles cookie consent before login', async () => {
      const cookieButton = createMockLocator({ isVisible: true });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector === 'button:has-text("Accept All")') {
          return cookieButton;
        }
        return createMockLocator();
      });

      const loginPage = new LoginPage(mockPage);
      await loginPage.login('user', 'pass');

      expect(cookieButton.click).toHaveBeenCalled();
    });

    it('throws error when login fails (athlete name not visible)', async () => {
      const athleteName = createMockLocator({
        shouldThrow: true,
        throwMessage: 'Timeout waiting for athlete name',
      });

      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector === 'div[class="trainingPeaksAthleteHomeHeader"]') {
          return athleteName;
        }
        if (selector === 'button:has-text("Accept All")') {
          return createMockLocator({ shouldThrow: true });
        }
        return createMockLocator();
      });

      const loginPage = new LoginPage(mockPage);

      await expect(loginPage.login('user', 'pass')).rejects.toThrow(
        'Timeout waiting for athlete name'
      );
    });
  });
});
