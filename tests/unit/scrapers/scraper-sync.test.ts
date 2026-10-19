import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import type { Locator } from 'playwright';
import { scrapeTrainingPeaks } from '../../../src/scrapers/trainingpeaks-scraper.js';
import { CalendarPage, LoginPage } from '../../../src/scrapers/pages/index.js';
import { IntervalsApiClient } from '../../../src/clients/intervals-client.js';
import { syncWeek } from '../../../src/intervals/sync/sync-week.js';
import { createMockLocator } from '../../mocks/playwright-mocks.js';

vi.mock('playwright', () => ({
  chromium: {
    launch: () =>
      Promise.resolve({
        newContext: () =>
          Promise.resolve({
            newPage: () => Promise.resolve({ locator: vi.fn(), goto: vi.fn() }),
          }),
        close: () => Promise.resolve(),
      }),
  },
}));
vi.mock('../../../src/utils/credentials.js', () => ({
  loadTrainingPeaksCredentials: () => ({
    username: 'offline',
    password: 'offline',
    base_url: 'http://localhost',
    calendar_url: 'http://localhost/calendar',
  }),
}));

describe('scraped plan calendar safety', () => {
  let directory: string;
  let getWorkouts: MockInstance<CalendarPage['getWorkoutsForDay']>;
  // Existing locator fixtures are untyped; this test only passes the opaque card to extraction.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const locator: Locator = createMockLocator();
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'scraper-sync-'));
    vi.spyOn(LoginPage.prototype, 'isLoginPage').mockResolvedValue(false);
    vi.spyOn(CalendarPage.prototype, 'navigate').mockResolvedValue(undefined);
    vi.spyOn(CalendarPage.prototype, 'navigateToWeek').mockResolvedValue(undefined);
    vi.spyOn(CalendarPage.prototype, 'takeScreenshot').mockResolvedValue(undefined);
    getWorkouts = vi.spyOn(CalendarPage.prototype, 'getWorkoutsForDay').mockResolvedValue([]);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('Unexpected remote request');
      })
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    rmSync(directory, { recursive: true, force: true });
  });

  it('omits confirmed rest days and syncs only the real session', async () => {
    getWorkouts.mockImplementation((date) =>
      Promise.resolve(date === '2026-10-19' ? [locator] : [])
    );
    vi.spyOn(CalendarPage.prototype, 'extractWorkoutData').mockResolvedValue({
      title: 'Easy Bike',
      description: 'Keep it easy',
      duration: '1h 30min',
      discipline: 'Bike',
    });
    const plan = await scrapeTrainingPeaks('2026-10-19');
    expect(plan?.workouts).toEqual([
      {
        day: 'Monday',
        date: '2026-10-19',
        description: 'Easy Bike\nKeep it easy',
        duration_minutes: 90,
        discipline: 'Bike',
        trainer_notes: null,
      },
    ]);
    const filePath = join(directory, 'plan.json');
    writeFileSync(filePath, JSON.stringify(plan));
    const client = new IntervalsApiClient({
      athlete_id: 'offline',
      api_key: 'offline',
      base_url: 'https://offline.invalid',
    });
    vi.spyOn(client, 'getEvents').mockResolvedValue([]);
    const create = vi.spyOn(client, 'createEvent').mockResolvedValue({
      id: 'bike-1',
      athlete_id: 'offline',
      start_date_local: '2026-10-19T00:00:00',
      category: 'WORKOUT',
      name: 'Easy Bike',
      type: 'Ride',
    });
    const update = vi.spyOn(client, 'updateEvent');
    await syncWeek(client, { weekStartDate: '2026-10-19', filePath });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Easy Bike', moving_time: 5400 })
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('returns no plan after an unreadable day', async () => {
    getWorkouts.mockRejectedValue(new Error('Unreadable day'));
    expect(await scrapeTrainingPeaks('2026-10-19')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns no plan when a workout cannot be extracted', async () => {
    getWorkouts.mockResolvedValue([locator]);
    vi.spyOn(CalendarPage.prototype, 'extractWorkoutData').mockResolvedValue(null);
    expect(await scrapeTrainingPeaks('2026-10-19')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
