import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import type { ActivityData, EventData, WellnessData } from '../types/intervals-types.js';

export function getWeekDataPaths(weekStart: string, outputDir?: string) {
  const wellnessDir = outputDir || 'data/health/wellness';
  const trainingDir = outputDir || 'data/training/analysis';
  return {
    wellness: join(wellnessDir, `${weekStart}_wellness.json`),
    activities: join(trainingDir, `${weekStart}_activities.json`),
    events: join(trainingDir, `${weekStart}_events.json`),
  };
}

export function hasWeekData(weekStart: string, outputDir?: string): boolean {
  const paths = getWeekDataPaths(weekStart, outputDir);
  return existsSync(paths.wellness) && existsSync(paths.activities) && existsSync(paths.events);
}

function saveCollection(
  records: WellnessData[] | ActivityData[] | EventData[],
  weekStart: string,
  kind: 'wellness' | 'activities' | 'events',
  outputDir?: string
): string {
  const filePath = getWeekDataPaths(weekStart, outputDir)[kind];
  mkdirSync(dirname(filePath), { recursive: true });
  const data = {
    fetched_at: new Date().toISOString(),
    week_start: weekStart,
    count: records.length,
    [kind]: records,
  };
  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return filePath;
}

export function saveWellnessData(records: WellnessData[], weekStart: string, outputDir?: string) {
  return saveCollection(records, weekStart, 'wellness', outputDir);
}

export function saveActivitiesData(records: ActivityData[], weekStart: string, outputDir?: string) {
  return saveCollection(records, weekStart, 'activities', outputDir);
}

export function saveEventsData(records: EventData[], weekStart: string, outputDir?: string) {
  return saveCollection(records, weekStart, 'events', outputDir);
}

async function loadCollection<T>(
  filePath: string,
  kind: 'wellness' | 'activities' | 'events'
): Promise<T[]> {
  if (!existsSync(filePath)) {
    throw new Error(`Weekly data not found: ${filePath}`);
  }

  // Keep filesystem errors distinct from malformed saved content.
  const { readFileSync } = await import('fs');
  const content = readFileSync(filePath, 'utf-8');
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid weekly data: ${filePath} (malformed JSON)`, { cause: error });
  }
  if (
    typeof data !== 'object' ||
    data === null ||
    !Array.isArray((data as Record<string, unknown>)[kind])
  ) {
    throw new Error(`Invalid weekly data: ${filePath} (expected "${kind}" array)`);
  }
  return (data as Record<string, T[]>)[kind];
}

export function loadWellnessData(filePath: string): Promise<WellnessData[]> {
  return loadCollection<WellnessData>(filePath, 'wellness');
}

export function loadActivitiesData(filePath: string): Promise<ActivityData[]> {
  return loadCollection<ActivityData>(filePath, 'activities');
}

export function loadEventsData(filePath: string): Promise<EventData[]> {
  return loadCollection<EventData>(filePath, 'events');
}
