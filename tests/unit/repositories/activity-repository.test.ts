/**
 * Activity Repository Tests
 *
 * Tests for FileSystemActivityRepository - activity data storage and retrieval
 */

/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'fs';
import {
  FileSystemActivityRepository,
  type ActivityDataFile,
} from '../../../src/repositories/activity-repository.js';
import type { ActivityData } from '../../../src/types/intervals-types.js';

// Mock fs module
vi.mock('fs', () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn(),
  statSync: vi.fn(),
}));

// Mock logger to prevent console output
vi.mock('../../../src/utils/logger.js', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

describe('FileSystemActivityRepository', () => {
  const basePath = 'data/training/analysis';
  let repository: FileSystemActivityRepository;

  const mockActivity: ActivityData = {
    id: 'act_123',
    start_date_local: '2026-01-26T08:00:00',
    name: 'Morning Run',
    type: 'Run',
    moving_time: 3600,
    elapsed_time: 3800,
    distance: 10000,
    icu_training_load: 50,
    average_heartrate: 145,
    max_heartrate: 165,
    paired_event_id: null,
  };

  const mockActivities: ActivityData[] = [
    mockActivity,
    {
      ...mockActivity,
      id: 'act_456',
      name: 'Evening Swim',
      type: 'Swim',
      distance: 2000,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new FileSystemActivityRepository(basePath);
  });

  describe('constructor', () => {
    it('uses default base path when not provided', () => {
      const defaultRepo = new FileSystemActivityRepository();
      const filePath = defaultRepo.getFilePath('2026-01-26');
      // Cross-platform: check for path components
      expect(filePath).toContain('data');
      expect(filePath).toContain('training');
      expect(filePath).toContain('analysis');
    });

    it('uses custom base path when provided', () => {
      const customRepo = new FileSystemActivityRepository('custom/path');
      const filePath = customRepo.getFilePath('2026-01-26');
      // Cross-platform: check for path components
      expect(filePath).toContain('custom');
      expect(filePath).toContain('path');
    });
  });

  describe('getFilePath', () => {
    it('returns correct file path for week start date', () => {
      const filePath = repository.getFilePath('2026-01-26');
      // Use toContain for cross-platform compatibility (Windows uses \ vs Unix /)
      expect(filePath).toContain('data');
      expect(filePath).toContain('training');
      expect(filePath).toContain('analysis');
      expect(filePath).toContain('2026-01-26_activities.json');
    });

    it('handles different date formats consistently', () => {
      const path1 = repository.getFilePath('2026-01-26');
      const path2 = repository.getFilePath('2026-02-02');
      expect(path1).toContain('2026-01-26_activities.json');
      expect(path2).toContain('2026-02-02_activities.json');
    });
  });

  describe('exists', () => {
    it('returns true when file exists', () => {
      vi.mocked(existsSync).mockReturnValue(true);

      const result = repository.exists('2026-01-26');

      expect(result).toBe(true);
      // Check that existsSync was called with a path containing expected components
      const calledPath = vi.mocked(existsSync).mock.calls[0][0] as string;
      expect(calledPath).toContain('2026-01-26_activities.json');
    });

    it('returns false when file does not exist', () => {
      vi.mocked(existsSync).mockReturnValue(false);

      const result = repository.exists('2026-01-26');

      expect(result).toBe(false);
    });
  });

  describe('save', () => {
    it('creates directory if it does not exist', () => {
      vi.mocked(statSync).mockReturnValue({ size: 500 } as any);

      repository.save(mockActivities, '2026-01-26');

      expect(mkdirSync).toHaveBeenCalled();
      const [dirPath, options] = vi.mocked(mkdirSync).mock.calls[0];
      // Cross-platform: check directory path contains expected components
      expect(dirPath).toContain('data');
      expect(dirPath).toContain('training');
      expect(dirPath).toContain('analysis');
      expect(options).toEqual({ recursive: true });
    });

    it('writes correctly formatted JSON to file', () => {
      vi.mocked(statSync).mockReturnValue({ size: 500 } as any);

      repository.save(mockActivities, '2026-01-26');

      expect(writeFileSync).toHaveBeenCalled();
      const [filePath, content, encoding] = vi.mocked(writeFileSync).mock.calls[0];
      expect(filePath).toContain('2026-01-26_activities.json');
      expect(encoding).toBe('utf-8');

      // Verify JSON structure
      const parsed = JSON.parse(content as string) as ActivityDataFile;
      expect(parsed.week_start).toBe('2026-01-26');
      expect(parsed.count).toBe(2);
      expect(parsed.activities).toHaveLength(2);
      expect(parsed.fetched_at).toBeDefined();
    });

    it('returns the file path after saving', () => {
      vi.mocked(statSync).mockReturnValue({ size: 500 } as any);

      const result = repository.save(mockActivities, '2026-01-26');

      expect(result).toContain('2026-01-26_activities.json');
    });

    it('throws error when file is too small (write failed)', () => {
      vi.mocked(statSync).mockReturnValue({ size: 5 } as any); // Below MIN_SIZE_BYTES

      expect(() => repository.save(mockActivities, '2026-01-26')).toThrow(
        /Failed to write activity data.*file too small/
      );
    });

    it('saves empty array successfully', () => {
      vi.mocked(statSync).mockReturnValue({ size: 100 } as any);

      const result = repository.save([], '2026-01-26');

      expect(result).toContain('2026-01-26_activities.json');
      const [, content] = vi.mocked(writeFileSync).mock.calls[0];
      const parsed = JSON.parse(content as string) as ActivityDataFile;
      expect(parsed.count).toBe(0);
      expect(parsed.activities).toEqual([]);
    });
  });

  describe('load', () => {
    it('returns null when file does not exist', () => {
      vi.mocked(existsSync).mockReturnValue(false);

      const result = repository.load('2026-01-26');

      expect(result).toBeNull();
    });

    it('returns activities when file exists and is valid', () => {
      const fileContent: ActivityDataFile = {
        fetched_at: '2026-01-26T12:00:00.000Z',
        week_start: '2026-01-26',
        count: 2,
        activities: mockActivities,
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(fileContent));

      const result = repository.load('2026-01-26');

      expect(result).toEqual(mockActivities);
      // Verify readFileSync was called with correct path (cross-platform)
      const calledPath = vi.mocked(readFileSync).mock.calls[0][0] as string;
      expect(calledPath).toContain('2026-01-26_activities.json');
      expect(vi.mocked(readFileSync).mock.calls[0][1]).toBe('utf-8');
    });

    it('throws error when file contains invalid JSON', () => {
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue('{ invalid json }');

      expect(() => repository.load('2026-01-26')).toThrow(/Failed to load activity data/);
    });

    it('throws error when file read fails', () => {
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockImplementation(() => {
        throw new Error('ENOENT: no such file');
      });

      expect(() => repository.load('2026-01-26')).toThrow(/Failed to load activity data/);
    });

    it('handles empty activities array in file', () => {
      const fileContent: ActivityDataFile = {
        fetched_at: '2026-01-26T12:00:00.000Z',
        week_start: '2026-01-26',
        count: 0,
        activities: [],
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(fileContent));

      const result = repository.load('2026-01-26');

      expect(result).toEqual([]);
    });
  });

  describe('integration scenarios', () => {
    it('save followed by load returns same data', () => {
      // Simulate save
      vi.mocked(statSync).mockReturnValue({ size: 500 } as any);
      repository.save(mockActivities, '2026-01-26');

      // Capture what was written
      const [, writtenContent] = vi.mocked(writeFileSync).mock.calls[0];

      // Simulate load
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(writtenContent as string);

      const loadedData = repository.load('2026-01-26');

      expect(loadedData).toEqual(mockActivities);
    });

    it('exists returns true after save', () => {
      vi.mocked(statSync).mockReturnValue({ size: 500 } as any);
      vi.mocked(existsSync).mockReturnValue(false);

      // Before save
      expect(repository.exists('2026-01-26')).toBe(false);

      // Save
      repository.save(mockActivities, '2026-01-26');

      // After save (simulate file now exists)
      vi.mocked(existsSync).mockReturnValue(true);
      expect(repository.exists('2026-01-26')).toBe(true);
    });
  });
});
