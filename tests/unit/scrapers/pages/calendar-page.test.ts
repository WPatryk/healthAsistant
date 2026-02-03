/**
 * CalendarPage Tests
 *
 * Tests for the TrainingPeaks Calendar Page Object
 */

/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-explicit-any */

import { describe, it, expect, vi } from 'vitest';
import { CalendarPage } from '../../../../src/scrapers/pages/CalendarPage.js';
import { createMockLocator, createMockPage } from '../../../mocks/playwright-mocks.js';

describe('CalendarPage', () => {
  describe('constructor', () => {
    it('creates locator for calendar container', () => {
      const mockPage = createMockPage();
      new CalendarPage(mockPage);

      expect(mockPage.locator).toHaveBeenCalledWith('.calendars');
    });
  });

  describe('navigate', () => {
    it('navigates to calendar URL and waits for container', async () => {
      const calendarContainer = createMockLocator({ isVisible: true });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockReturnValue(calendarContainer);

      const calendarPage = new CalendarPage(mockPage);
      await calendarPage.navigate('https://app.trainingpeaks.com/calendar');

      expect(mockPage.goto).toHaveBeenCalledWith('https://app.trainingpeaks.com/calendar', {
        waitUntil: 'domcontentloaded',
      });
      expect(calendarContainer.waitFor).toHaveBeenCalledWith({
        state: 'visible',
        timeout: 30000,
      });
    });

    it('throws when calendar container not visible', async () => {
      const calendarContainer = createMockLocator({
        shouldThrow: true,
        throwMessage: 'Calendar not found',
      });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockReturnValue(calendarContainer);

      const calendarPage = new CalendarPage(mockPage);

      await expect(calendarPage.navigate('https://app.trainingpeaks.com/calendar')).rejects.toThrow(
        'Calendar not found'
      );
    });
  });

  describe('navigateToWeek', () => {
    it('constructs URL with startDate parameter', async () => {
      const dayLocator = createMockLocator({ isVisible: true });
      const mockPage = createMockPage({
        url: 'https://app.trainingpeaks.com/calendar?existing=param',
      });
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector.includes('data-date')) {
          return dayLocator;
        }
        return createMockLocator();
      });

      const calendarPage = new CalendarPage(mockPage);
      await calendarPage.navigateToWeek('2026-01-26');

      expect(mockPage.goto).toHaveBeenCalledWith(
        'https://app.trainingpeaks.com/calendar?startDate=2026-01-26',
        { waitUntil: 'domcontentloaded' }
      );
    });

    it('waits for timeout before verifying week loaded', async () => {
      const mockPage = createMockPage();
      const calendarPage = new CalendarPage(mockPage);

      await calendarPage.navigateToWeek('2026-01-26');

      expect(mockPage.waitForTimeout).toHaveBeenCalledWith(2000);
    });

    it('handles day locator not visible gracefully', async () => {
      const dayLocator = createMockLocator({
        shouldThrow: true,
        throwMessage: 'Day not visible',
      });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector.includes('data-date')) {
          return dayLocator;
        }
        return createMockLocator();
      });

      const calendarPage = new CalendarPage(mockPage);

      // Should not throw, just warn
      await expect(calendarPage.navigateToWeek('2026-01-26')).resolves.not.toThrow();
    });
  });

  describe('isCalendarVisible', () => {
    it('returns true when calendar container is visible', async () => {
      const calendarContainer = createMockLocator({ isVisible: true });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockReturnValue(calendarContainer);

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.isCalendarVisible();

      expect(result).toBe(true);
      expect(calendarContainer.waitFor).toHaveBeenCalledWith({
        state: 'visible',
        timeout: 5000,
      });
    });

    it('returns false when calendar container times out', async () => {
      const calendarContainer = createMockLocator({
        shouldThrow: true,
        throwMessage: 'Timeout',
      });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockReturnValue(calendarContainer);

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.isCalendarVisible();

      expect(result).toBe(false);
    });
  });

  describe('getWorkoutsForDay', () => {
    it('returns empty array when day is not visible', async () => {
      const dayLocator = createMockLocator({ isVisible: false });
      dayLocator.isVisible = vi.fn().mockResolvedValue(false);

      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector.includes('data-date')) {
          return dayLocator;
        }
        return createMockLocator();
      });

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.getWorkoutsForDay('2026-01-26');

      expect(result).toEqual([]);
    });

    it('returns empty array when activities container not loaded', async () => {
      const activitiesLocator = createMockLocator({
        shouldThrow: true,
        throwMessage: 'Activities not found',
      });
      const dayLocator = createMockLocator({ isVisible: true });
      dayLocator.isVisible = vi.fn().mockResolvedValue(true);
      dayLocator.locator = vi.fn().mockReturnValue(activitiesLocator);

      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector.includes('data-date')) {
          return dayLocator;
        }
        return createMockLocator();
      });

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.getWorkoutsForDay('2026-01-26');

      expect(result).toEqual([]);
    });

    it('returns workout locators for each workout card', async () => {
      const workoutLocator1 = createMockLocator();
      const workoutLocator2 = createMockLocator();

      const workoutCardsLocator = createMockLocator({ count: 2 });
      workoutCardsLocator.nth = vi.fn().mockImplementation((index: number) => {
        return index === 0 ? workoutLocator1 : workoutLocator2;
      });

      const activitiesLocator = createMockLocator({ isVisible: true });
      activitiesLocator.locator = vi.fn().mockReturnValue(workoutCardsLocator);

      const dayLocator = createMockLocator({ isVisible: true });
      dayLocator.isVisible = vi.fn().mockResolvedValue(true);
      dayLocator.locator = vi.fn().mockReturnValue(activitiesLocator);

      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector.includes('data-date')) {
          return dayLocator;
        }
        return createMockLocator();
      });

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.getWorkoutsForDay('2026-01-26');

      expect(result).toHaveLength(2);
      expect(workoutCardsLocator.nth).toHaveBeenCalledWith(0);
      expect(workoutCardsLocator.nth).toHaveBeenCalledWith(1);
    });
  });

  describe('extractWorkoutData', () => {
    it('extracts all workout fields', async () => {
      const workoutElement = createMockLocator({ attribute: 'activity workout run' });

      // Mock nested locators for each field
      const titleLocator = createMockLocator({ text: 'Morning Run' });
      titleLocator.first = vi.fn().mockReturnThis();

      const descriptionLocator = createMockLocator({ text: 'Easy 5k' });
      descriptionLocator.first = vi.fn().mockReturnThis();

      const durationLocator = createMockLocator({ text: '0:45:00' });
      durationLocator.first = vi.fn().mockReturnThis();

      const distanceLocator = createMockLocator({ text: '5.0km' });
      distanceLocator.first = vi.fn().mockReturnThis();

      const tssLocator = createMockLocator({ text: '50' });
      tssLocator.first = vi.fn().mockReturnThis();

      const coachCommentsLocator = createMockLocator({ text: 'Stay relaxed' });
      coachCommentsLocator.first = vi.fn().mockReturnThis();

      const plannedDurationLocator = createMockLocator({ text: '0:40:00' });
      plannedDurationLocator.first = vi.fn().mockReturnThis();

      const plannedDistanceLocator = createMockLocator({ text: '5.0km' });
      plannedDistanceLocator.first = vi.fn().mockReturnThis();

      const plannedTssLocator = createMockLocator({ text: '45' });
      plannedTssLocator.first = vi.fn().mockReturnThis();

      workoutElement.locator = vi.fn().mockImplementation((selector: string) => {
        if (selector === '.newActivityUItitle') return titleLocator;
        if (selector.includes('description')) return descriptionLocator;
        if (selector.includes('.duration .value')) return durationLocator;
        if (selector.includes('.distance .value')) return distanceLocator;
        if (selector.includes('.tss .value')) return tssLocator;
        if (selector.includes('coachComments')) return coachCommentsLocator;
        if (selector.includes('totalTimePlanned')) return plannedDurationLocator;
        if (selector.includes('distancePlanned')) return plannedDistanceLocator;
        if (selector.includes('tssPlanned')) return plannedTssLocator;
        return createMockLocator();
      });

      const mockPage = createMockPage();
      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.extractWorkoutData(workoutElement);

      expect(result).not.toBeNull();
      expect(result?.title).toBe('Morning Run');
      expect(result?.description).toBe('Easy 5k');
      expect(result?.duration).toBe('0:45:00');
      expect(result?.distance).toBe('5.0km');
      expect(result?.tss).toBe('50');
      expect(result?.coachComments).toBe('Stay relaxed');
      expect(result?.discipline).toBe('Run');
    });

    it('extracts discipline from CSS classes', async () => {
      const testCases = [
        { classes: 'activity workout bike', expected: 'Bike' },
        { classes: 'activity workout run', expected: 'Run' },
        { classes: 'activity workout swim', expected: 'Swim' },
        { classes: 'activity workout strength', expected: 'Strength' },
        { classes: 'activity workout cycling', expected: 'Bike' },
        { classes: 'activity workout swimming', expected: 'Swim' },
        { classes: 'activity workout running', expected: 'Run' },
      ];

      for (const testCase of testCases) {
        const workoutElement = createMockLocator({ attribute: testCase.classes });
        const titleLocator = createMockLocator({ text: 'Test Workout' });
        titleLocator.first = vi.fn().mockReturnThis();
        workoutElement.locator = vi.fn().mockReturnValue(titleLocator);

        const mockPage = createMockPage();
        const calendarPage = new CalendarPage(mockPage);
        const result = await calendarPage.extractWorkoutData(workoutElement);

        expect(result?.discipline).toBe(testCase.expected);
      }
    });

    it('returns undefined discipline when no sport class found', async () => {
      const workoutElement = createMockLocator({ attribute: 'activity workout' });
      const titleLocator = createMockLocator({ text: 'Mystery Workout' });
      titleLocator.first = vi.fn().mockReturnThis();
      workoutElement.locator = vi.fn().mockReturnValue(titleLocator);

      const mockPage = createMockPage();
      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.extractWorkoutData(workoutElement);

      expect(result?.discipline).toBeUndefined();
    });

    it('returns "Untitled Workout" when title is empty', async () => {
      const workoutElement = createMockLocator({ attribute: 'activity workout' });
      const emptyLocator = createMockLocator({ text: '' });
      emptyLocator.first = vi.fn().mockReturnThis();
      workoutElement.locator = vi.fn().mockReturnValue(emptyLocator);

      const mockPage = createMockPage();
      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.extractWorkoutData(workoutElement);

      expect(result?.title).toBe('Untitled Workout');
    });

    it('returns null when extraction fails', async () => {
      const workoutElement = createMockLocator();
      workoutElement.locator = vi.fn().mockImplementation(() => {
        throw new Error('Element detached');
      });

      const mockPage = createMockPage();
      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.extractWorkoutData(workoutElement);

      expect(result).toBeNull();
    });
  });

  describe('takeScreenshot', () => {
    it('takes screenshot with full page option', async () => {
      const mockPage = createMockPage();
      const calendarPage = new CalendarPage(mockPage);

      await calendarPage.takeScreenshot('/path/to/screenshot.png');

      expect(mockPage.screenshot).toHaveBeenCalledWith({
        path: '/path/to/screenshot.png',
        fullPage: true,
      });
    });
  });

  describe('getCurrentWeekRange', () => {
    it('returns week range text when element exists', async () => {
      const weekRangeLocator = createMockLocator({ text: 'Jan 20 - Jan 26, 2026' });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockReturnValue(weekRangeLocator);

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.getCurrentWeekRange();

      expect(result).toBe('Jan 20 - Jan 26, 2026');
    });

    it('returns null when week range element not found', async () => {
      const weekRangeLocator = createMockLocator({
        shouldThrow: true,
        throwMessage: 'Element not found',
      });
      const mockPage = createMockPage();
      mockPage.locator = vi.fn().mockReturnValue(weekRangeLocator);

      const calendarPage = new CalendarPage(mockPage);
      const result = await calendarPage.getCurrentWeekRange();

      expect(result).toBeNull();
    });
  });
});
