import { Page, Locator } from 'playwright';

/**
 * Workout data structure as it appears in TrainingPeaks
 */
export interface WorkoutElement {
  title: string;
  description: string;
  duration?: string;
  distance?: string;
  tss?: string;
  discipline?: string;
  coachComments?: string;
  plannedDuration?: string;
  plannedDistance?: string;
  plannedTss?: string;
}

/**
 * Page Object for TrainingPeaks Calendar Page
 *
 * Handles all calendar-related interactions and element locators
 * All selectors are based on actual TrainingPeaks DOM structure
 */
export class CalendarPage {
  readonly page: Page;

  // Base calendar locators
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
   * Navigate to a specific week by date
   * Uses URL query parameter to jump to the correct week
   * TrainingPeaks calendar URL format: /calendar?startDate=YYYY-MM-DD
   */
  async navigateToWeek(dateInWeek: string): Promise<void> {
    console.log(`Navigating to week containing ${dateInWeek}...`);

    // TrainingPeaks uses startDate query parameter to show specific week
    const currentUrl = this.page.url();
    const baseUrl = currentUrl.split('?')[0];
    const newUrl = `${baseUrl}?startDate=${dateInWeek}`;

    await this.page.goto(newUrl, { waitUntil: 'domcontentloaded' });

    // Wait for calendar to reload with new week
    await this.page.waitForTimeout(2000); // Give it time to load the correct week

    // Verify the week loaded by checking if the target date exists
    const dayLocator = this.getDayLocator(dateInWeek);
    try {
      await dayLocator.waitFor({ state: 'visible', timeout: 5000 });
      console.log(`✓ Week loaded successfully (${dateInWeek} is visible)`);
    } catch {
      console.warn(`⚠ Warning: Could not verify week loaded correctly`);
    }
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
   * Uses data-date attribute: <div class="dayContainer" data-date="2025-11-18">
   */
  private getDayLocator(dateString: string): Locator {
    return this.page.locator(`.dayContainer[data-date="${dateString}"]`);
  }

  /**
   * Get all workout elements for a specific day
   * Selects workout cards: <div class="activity workout" data-workoutid="...">
   * Waits for the activities container to load before checking for workouts
   */
  async getWorkoutsForDay(dateString: string): Promise<Locator[]> {
    const dayContainer = this.getDayLocator(dateString);

    // Check if day exists and is visible
    const isVisible = await dayContainer.isVisible().catch(() => false);
    if (!isVisible) {
      console.log(`  Day ${dateString} not found or not visible`);
      return [];
    }

    // Wait for activities container to be present (ensures day content has loaded)
    // This prevents race conditions in headless mode where we check before content loads
    const activitiesContainer = dayContainer.locator('.activities');
    try {
      await activitiesContainer.waitFor({ state: 'attached', timeout: 5000 });
    } catch {
      console.log(`  Day ${dateString} activities container not loaded`);
      return [];
    }

    // Now safely check for workout cards
    const workoutCards = activitiesContainer.locator('.activity.workout');

    const count = await workoutCards.count();
    const workouts: Locator[] = [];

    for (let i = 0; i < count; i++) {
      workouts.push(workoutCards.nth(i));
    }

    return workouts;
  }

  /**
   * Extract workout data from a workout element
   * Extracts all relevant fields from the TrainingPeaks workout card
   */
  async extractWorkoutData(workoutElement: Locator): Promise<WorkoutElement | null> {
    try {
      // Title: <h6 class="newActivityUItitle">
      const title = await this.getTextContent(workoutElement.locator('.newActivityUItitle'));

      // Description: <span class="description"> inside .userPreferredFields
      const description = await this.getTextContent(
        workoutElement.locator('.userPreferredFields .description')
      );

      // Duration: <span class="value"> inside .keyStats .duration
      const duration = await this.getTextContent(
        workoutElement.locator('.keyStats .duration .value')
      );

      // Distance: <span class="value"> inside .keyStats .distance
      const distance = await this.getTextContent(
        workoutElement.locator('.keyStats .distance .value')
      );

      // TSS: <span class="value"> inside .keyStats .tss
      const tss = await this.getTextContent(workoutElement.locator('.keyStats .tss .value'));

      // Coach Comments: <span class="coachComments"> inside .userPreferredFields
      const coachComments = await this.getTextContent(
        workoutElement.locator('.userPreferredFields .coachComments')
      );

      // Planned Duration: <span class="totalTimePlanned"> inside .userPreferredFields
      const plannedDuration = await this.getTextContent(
        workoutElement.locator('.userPreferredFields .totalTimePlanned')
      );

      // Planned Distance: <span class="distancePlanned"> inside .userPreferredFields
      const plannedDistance = await this.getTextContent(
        workoutElement.locator('.userPreferredFields .distancePlanned')
      );

      // Planned TSS: <span class="tssPlanned"> inside .userPreferredFields
      const plannedTss = await this.getTextContent(
        workoutElement.locator('.userPreferredFields .tssPlanned')
      );

      // Discipline: Extract from CSS classes on workout element
      // TrainingPeaks uses classes like: "activity workout bike", "activity workout run", etc.
      const discipline = await this.extractDisciplineFromClasses(workoutElement);

      return {
        title: title || 'Untitled Workout',
        description: description || '',
        duration,
        distance,
        tss,
        discipline,
        coachComments,
        plannedDuration,
        plannedDistance,
        plannedTss,
      };
    } catch (error) {
      console.error('  Error extracting workout data:', error);
      return null;
    }
  }

  /**
   * Extract sport discipline from workout element CSS classes
   * TrainingPeaks adds sport-specific classes like: bike, run, swim, strength, etc.
   *
   * Example: <div class="activity workout bike ..."> → "Bike"
   */
  private async extractDisciplineFromClasses(workoutElement: Locator): Promise<string | undefined> {
    try {
      const classAttr = await workoutElement.getAttribute('class', { timeout: 2000 });
      if (!classAttr) return undefined;

      const classes = classAttr.toLowerCase().split(/\s+/);

      // Map TrainingPeaks CSS classes to sport names
      // Common patterns: bike, run, swim, strength, other
      const disciplineMap: Record<string, string> = {
        bike: 'Bike',
        cycling: 'Bike',
        ride: 'Bike',
        run: 'Run',
        running: 'Run',
        swim: 'Swim',
        swimming: 'Swim',
        strength: 'Strength',
        weights: 'Strength',
        gym: 'Strength',
        other: 'Other',
        default: 'Other',
      };

      // Find first matching sport class
      for (const cls of classes) {
        if (disciplineMap[cls]) {
          return disciplineMap[cls];
        }
      }

      return undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Helper method to safely get text content from a locator
   * Uses short timeout since many fields are optional
   */
  private async getTextContent(locator: Locator): Promise<string | undefined> {
    try {
      const text = await locator.first().innerText({ timeout: 500 });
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
   * Get current week's date range displayed in calendar
   * This can help verify we're looking at the right week
   */
  async getCurrentWeekRange(): Promise<string | null> {
    try {
      const weekRangeElement = this.page.locator('.week-range, .calendar-header .date-range');
      return await weekRangeElement.innerText({ timeout: 3000 });
    } catch {
      return null;
    }
  }
}
