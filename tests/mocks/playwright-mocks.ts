/**
 * Playwright Mocks for Testing
 *
 * Provides mock implementations of Playwright's Page and Locator classes
 * for unit testing Page Objects without a real browser.
 */

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */

import { vi } from 'vitest';

/**
 * Mock Locator that simulates Playwright Locator behavior
 */
export interface MockLocatorOptions {
  isVisible?: boolean;
  text?: string;
  count?: number;
  attribute?: string;
  shouldThrow?: boolean;
  throwMessage?: string;
}

export function createMockLocator(options: MockLocatorOptions = {}): any {
  const {
    isVisible = true,
    text = '',
    count = 0,
    attribute,
    shouldThrow = false,
    throwMessage = 'Element not found',
  } = options;

  const mockLocator: any = {
    // State methods
    isVisible: vi.fn().mockResolvedValue(isVisible),
    waitFor: vi.fn().mockImplementation(async (_opts?: { state?: string; timeout?: number }) => {
      if (shouldThrow) {
        throw new Error(throwMessage);
      }
      return Promise.resolve();
    }),
    count: vi.fn().mockResolvedValue(count),

    // Content methods
    innerText: vi.fn().mockImplementation(() => {
      if (shouldThrow) throw new Error(throwMessage);
      return Promise.resolve(text);
    }),
    textContent: vi.fn().mockResolvedValue(text),
    getAttribute: vi.fn().mockResolvedValue(attribute),

    // Action methods
    fill: vi.fn().mockResolvedValue(undefined),
    click: vi.fn().mockResolvedValue(undefined),

    // Chaining methods
    locator: vi.fn().mockImplementation(() => createMockLocator({ ...options, count: 0 })),
    first: vi.fn().mockReturnThis(),
    nth: vi.fn().mockImplementation(() => createMockLocator(options)),
  };

  return mockLocator;
}

/**
 * Mock Page that simulates Playwright Page behavior
 */
export interface MockPageOptions {
  url?: string;
  locators?: Record<string, MockLocatorOptions>;
}

export function createMockPage(options: MockPageOptions = {}): any {
  const { url = 'https://app.trainingpeaks.com/', locators = {} } = options;

  const mockPage: any = {
    // Navigation
    goto: vi.fn().mockResolvedValue(undefined),
    url: vi.fn().mockReturnValue(url),
    waitForTimeout: vi.fn().mockResolvedValue(undefined),

    // Screenshot
    screenshot: vi.fn().mockResolvedValue(undefined),

    // Locator factory
    locator: vi.fn().mockImplementation((selector: string) => {
      // Return specific mock if configured
      if (locators[selector]) {
        return createMockLocator(locators[selector]);
      }
      // Default mock locator
      return createMockLocator();
    }),
  };

  return mockPage;
}

/**
 * Create a mock page configured for login page testing
 */
export function createMockLoginPage(
  options: {
    isLoginPage?: boolean;
    loginSuccess?: boolean;
    hasCookieBanner?: boolean;
  } = {}
): any {
  const { isLoginPage = true, loginSuccess = true, hasCookieBanner = false } = options;

  return createMockPage({
    url: 'https://app.trainingpeaks.com/login',
    locators: {
      'input[id="Username"]': {
        isVisible: isLoginPage,
        shouldThrow: !isLoginPage,
      },
      'input[id="Password"]': {
        isVisible: isLoginPage,
      },
      'button[id="btnSubmit"]': {
        isVisible: isLoginPage,
      },
      'button:has-text("Accept All")': {
        isVisible: hasCookieBanner,
        shouldThrow: !hasCookieBanner,
      },
      'div[class="trainingPeaksAthleteHomeHeader"]': {
        isVisible: loginSuccess,
        shouldThrow: !loginSuccess,
        throwMessage: 'Login failed - athlete header not found',
      },
    },
  });
}

/**
 * Create a mock page configured for calendar page testing
 */
export function createMockCalendarPage(
  options: {
    isCalendarVisible?: boolean;
    workoutCount?: number;
    workoutClasses?: string;
    workoutTitle?: string;
    workoutDescription?: string;
  } = {}
): any {
  const {
    isCalendarVisible = true,
    workoutCount = 0,
    workoutClasses = 'activity workout run',
    workoutTitle = 'Easy Run',
    workoutDescription = '40 minutes easy',
  } = options;

  const workoutLocator = createMockLocator({
    count: workoutCount,
    attribute: workoutClasses,
    text: workoutTitle,
  });

  // Make the workout locator return proper nested locators
  workoutLocator.locator = vi.fn().mockImplementation((selector: string) => {
    if (selector === '.newActivityUItitle') {
      return createMockLocator({ text: workoutTitle });
    }
    if (selector.includes('.description')) {
      return createMockLocator({ text: workoutDescription });
    }
    if (selector.includes('.duration')) {
      return createMockLocator({ text: '0:40:00' });
    }
    if (selector.includes('.coachComments')) {
      return createMockLocator({ text: 'Great job!' });
    }
    return createMockLocator({ text: '' });
  });

  const dayContainerLocator = createMockLocator({
    isVisible: isCalendarVisible,
  });

  dayContainerLocator.locator = vi.fn().mockImplementation((selector: string) => {
    if (selector === '.activities') {
      const activitiesLocator = createMockLocator({ isVisible: true });
      activitiesLocator.locator = vi.fn().mockReturnValue(workoutLocator);
      return activitiesLocator;
    }
    return createMockLocator();
  });

  return createMockPage({
    url: 'https://app.trainingpeaks.com/calendar',
    locators: {
      '.calendars': {
        isVisible: isCalendarVisible,
        shouldThrow: !isCalendarVisible,
      },
    },
  });
}
