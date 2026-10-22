import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import { createHash } from 'crypto';
import { dirname, join } from 'path';
import type { ActivityData, EventData, WellnessData } from '../types/intervals-types.js';

/**
 * Without `outputDir`, the split default layout (`data/health/wellness`,
 * `data/training/analysis`) is relative to the working directory, or to `options.root`.
 * `options.root` is ignored when `outputDir` is given.
 */
export function getWeekDataPaths(
  weekStart: string,
  outputDir?: string,
  options?: { root?: string }
) {
  const root = outputDir === undefined ? (options?.root ?? '') : '';
  const wellnessDir = outputDir || join(root, 'data/health/wellness');
  const trainingDir = outputDir || join(root, 'data/training/analysis');
  return {
    wellness: join(wellnessDir, `${weekStart}_wellness.json`),
    activities: join(trainingDir, `${weekStart}_activities.json`),
    events: join(trainingDir, `${weekStart}_events.json`),
  };
}

export function hasWeekData(weekStart: string, outputDir?: string): boolean {
  const paths = getWeekDataPaths(weekStart, outputDir);
  try {
    assertWeekPublication(weekStart, outputDir);
    for (const kind of ['wellness', 'activities', 'events'] as const) {
      loadCollection(paths[kind], kind);
    }
    return true;
  } catch {
    return false;
  }
}

export function assertWeekPublication(
  weekStart: string,
  outputDir?: string,
  options?: { root?: string }
): void {
  const paths = getWeekDataPaths(weekStart, outputDir, options);
  const marker = join(dirname(paths.activities), `${weekStart}_publication.json`);
  // Unmarked legacy inputs retain optional-plan and best-effort history reads.
  if (!existsSync(marker)) return;
  try {
    const publication = JSON.parse(readFileSync(marker, 'utf8')) as {
      state?: unknown;
      sha256?: Partial<Record<'wellness' | 'activities' | 'events', unknown>>;
    };
    if (publication.state !== 'complete') throw new Error('Publication is pending');
    for (const kind of ['wellness', 'activities', 'events'] as const) {
      const hash = createHash('sha256').update(readFileSync(paths[kind])).digest('hex');
      if (publication.sha256?.[kind] !== hash) throw new Error(`Changed ${kind} file`);
    }
  } catch (error) {
    throw new Error(`Incomplete weekly publication: ${marker}. Run intervals:fetch again.`, {
      cause: error,
    });
  }
}

export function publishWeekData(
  data: { wellness: WellnessData[]; activities: ActivityData[]; events: EventData[] },
  weekStart: string,
  outputDir?: string
) {
  const paths = getWeekDataPaths(weekStart, outputDir);
  const marker = join(dirname(paths.activities), `${weekStart}_publication.json`);
  const sha256: Record<string, string> = {};
  for (const kind of ['wellness', 'activities', 'events'] as const) {
    const staged = `${paths[kind]}.staged`;
    saveCollection(data[kind], weekStart, kind, staged);
    sha256[kind] = createHash('sha256').update(readFileSync(staged)).digest('hex');
  }
  // Invalidate before the first replacement; failures must never fall back to legacy reads.
  writeFileSync(marker, JSON.stringify({ state: 'pending' }), 'utf8');
  for (const kind of ['wellness', 'activities', 'events'] as const) {
    renameSync(`${paths[kind]}.staged`, paths[kind]);
  }
  writeFileSync(`${marker}.staged`, JSON.stringify({ state: 'complete', sha256 }, null, 2), 'utf8');
  renameSync(`${marker}.staged`, marker);
  return paths;
}

function saveCollection(
  records: WellnessData[] | ActivityData[] | EventData[],
  weekStart: string,
  kind: 'wellness' | 'activities' | 'events',
  filePath: string
): string {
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
  return saveCollection(
    records,
    weekStart,
    'wellness',
    getWeekDataPaths(weekStart, outputDir).wellness
  );
}

export function saveActivitiesData(records: ActivityData[], weekStart: string, outputDir?: string) {
  return saveCollection(
    records,
    weekStart,
    'activities',
    getWeekDataPaths(weekStart, outputDir).activities
  );
}

export function saveEventsData(records: EventData[], weekStart: string, outputDir?: string) {
  return saveCollection(
    records,
    weekStart,
    'events',
    getWeekDataPaths(weekStart, outputDir).events
  );
}

function loadCollection<T>(filePath: string, kind: 'wellness' | 'activities' | 'events'): T[] {
  if (!existsSync(filePath)) {
    throw new Error(`Weekly data not found: ${filePath}`);
  }

  // Keep filesystem errors distinct from malformed saved content.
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
  return Promise.resolve().then(() => loadCollection<WellnessData>(filePath, 'wellness'));
}

export function loadActivitiesData(filePath: string): Promise<ActivityData[]> {
  return Promise.resolve().then(() => loadCollection<ActivityData>(filePath, 'activities'));
}

export function loadEventsData(filePath: string): Promise<EventData[]> {
  return Promise.resolve().then(() => loadCollection<EventData>(filePath, 'events'));
}
