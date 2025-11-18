import { Page, Locator } from 'playwright';

/**
 * Workout data structure as it appears in TrainingPeaks
 */
export interface WorkoutElement {
  title: string;
  description: string;
  duration?: string;
  discipline?: string;
  zones?: string;
}

/**
 * Page Object for TrainingPeaks Calendar Page
 *
 * Handles all calendar-related interactions and element locators
 *
 * NOTE: The selectors below are PLACEHOLDERS and need to be updated
 * based on actual TrainingPeaks DOM structure. Run the inspector to find:
 * 1. Calendar day container selector
 * 2. Workout card/item selector within a day
 * 3. Workout title selector
 * 4. Workout description selector
 * 5. Duration/time selector
 * 6. Discipline indicator selector
 */
export class CalendarPage {
  readonly page: Page;

  // Base calendar locators
  // TODO: Update these selectors after DOM inspection
  private readonly calendarContainer: Locator;

  constructor(page: Page) {
    this.page = page;

    // Main calendar container - the "calendars" div that contains the calendar view
    this.calendarContainer = page.locator('.calendars');
  }

  /**
   * Navigate to calendar page
   * Waits for the calendar container to appear instead of networkidle
   */
  async navigate(calendarUrl: string): Promise<void> {
    console.log('Navigating to calendar...');
    await this.page.goto(calendarUrl, { waitUntil: 'domcontentloaded' });

    console.log('Waiting for calendar to appear...');
    // Wait for the calendar container to be visible - better than networkidle
    await this.calendarContainer.waitFor({ state: 'visible', timeout: 30000 });
    console.log('Calendar loaded successfully');
  }

  /**
   * Check if calendar is visible and loaded
   */
  async isCalendarVisible(): Promise<boolean> {
    try {
      await this.calendarContainer.waitFor({ state: 'visible', timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get day container locator for a specific date
   *
   * TODO: Update selector pattern based on actual TrainingPeaks DOM
   * Common patterns:
   * - [data-date="YYYY-MM-DD"]
   * - [data-day="YYYY-MM-DD"]
   * - .calendar-day[data-date="YYYY-MM-DD"]
   */
  private getDayLocator(dateString: string): Locator {
    // TODO: Replace with actual selector
    // Example patterns to try:
    return this.page.locator(`[data-date="${dateString}"], [data-day="${dateString}"], .day-${dateString}`);
  }

  /**
   * Get all workout elements for a specific day
   *
   * TODO: Update workout card selector based on actual TrainingPeaks DOM
   * Common patterns:
   * - .workout-card
   * - .planned-workout
   * - .calendar-workout
   * - [data-workout-id]
   */
  async getWorkoutsForDay(dateString: string): Promise<Locator[]> {
    const dayContainer = this.getDayLocator(dateString);

    // Check if day exists and is visible
    const isVisible = await dayContainer.isVisible().catch(() => false);
    if (!isVisible) {
      console.log(`  Day ${dateString} not found or not visible`);
      return [];
    }

    // TODO: Replace with actual workout card selector
    // This should select individual workout items within the day
    const workoutCards = dayContainer.locator('.workout, .workout-card, .planned-workout');

    const count = await workoutCards.count();
    const workouts: Locator[] = [];

    for (let i = 0; i < count; i++) {
      workouts.push(workoutCards.nth(i));
    }

    return workouts;
  }

  /**
   * Extract workout data from a workout element
   *
   * TODO: Update selectors for workout details based on actual TrainingPeaks DOM
   */
  async extractWorkoutData(workoutElement: Locator): Promise<WorkoutElement | null> {
    try {
      // TODO: Replace these selectors with actual TrainingPeaks selectors
      // Common patterns:
      // - Title: .workout-title, .workout-name, h3, .title
      // - Description: .workout-description, .notes, .workout-details
      // - Duration: .duration, .workout-time, .time
      // - Discipline: .discipline, .workout-type, [data-discipline]

      const title = await this.getTextContent(
        workoutElement.locator('.workout-title, .title, h3')
      );

      const description = await this.getTextContent(
        workoutElement.locator('.workout-description, .description, .notes, .workout-details')
      );

      const duration = await this.getTextContent(
        workoutElement.locator('.duration, .workout-time, .time')
      );

      const discipline = await this.getTextContent(
        workoutElement.locator('.discipline, .workout-type, [data-discipline]')
      );

      const zones = await this.getTextContent(
        workoutElement.locator('.zones, .intensity, [data-zones]')
      );

      return {
        title: title || 'Untitled Workout',
        description: description || '',
        duration,
        discipline,
        zones
      };

    } catch (error) {
      console.error('  Error extracting workout data:', error);
      return null;
    }
  }

  /**
   * Helper method to safely get text content from a locator
   */
  private async getTextContent(locator: Locator): Promise<string | undefined> {
    try {
      const text = await locator.first().innerText({ timeout: 2000 });
      return text.trim();
    } catch {
      return undefined;
    }
  }

  /**
   * Take screenshot of calendar for debugging
   */
  async takeScreenshot(path: string): Promise<void> {
    await this.page.screenshot({ path, fullPage: true });
    console.log(`Screenshot saved to: ${path}`);
  }

  /**
   * Wait for calendar to load completely
   */
  async waitForCalendarLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2000);
  }

  /**
   * Get current week's date range displayed in calendar
   * This can help verify we're looking at the right week
   */
  async getCurrentWeekRange(): Promise<string | null> {
    try {
      // TODO: Update selector for week range display
      const weekRangeElement = this.page.locator('.week-range, .calendar-header .date-range');
      return await weekRangeElement.innerText({ timeout: 5000 });
    } catch {
      return null;
    }
  }
}
