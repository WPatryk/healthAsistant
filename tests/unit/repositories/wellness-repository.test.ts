/**
 * Wellness Repository Tests
 *
 * Tests for FileSystemWellnessRepository - wellness data storage and retrieval
 */

/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'fs';
import {
  FileSystemWellnessRepository,
  type WellnessDataFile,
} from '../../../src/repositories/wellness-repository.js';
import type { WellnessData } from '../../../src/types/intervals-types.js';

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

describe('FileSystemWellnessRepository', () => {
  const basePath = 'data/health/wellness';
  let repository: FileSystemWellnessRepository;

  const mockWellnessEntry: WellnessData = {
    id: '2026-01-26',
    ctl: 45.5,
    atl: 38.2,
    rampRate: 0.5,
    ctlLoad: 50,
    atlLoad: 45,
    sportInfo: { Run: { atl: 20, ctl: 25 } },
    updated: '2026-01-26T08:00:00Z',
    weight: 70.5,
    restingHR: 55,
    hrv: 65,
    hrvSDNN: 55,
    menstrualPhase: null,
    menstrualPhasePredicted: null,
    kcalConsumed: 2200,
    sleepSecs: 28800,
    sleepScore: 85,
    sleepQuality: 4,
    avgSleepingHR: 52,
    soreness: 2,
    fatigue: 3,
    stress: 2,
    mood: 4,
    motivation: 4,
    injury: 1,
    spO2: 98,
    systolic: 120,
    diastolic: 80,
    hydration: null,
    hydrationVolume: null,
    readiness: null,
    baevskySI: null,
    bloodGlucose: null,
    lactate: null,
    bodyFat: null,
    abdomen: null,
    vo2max: null,
    comments: 'Good recovery day',
  };

  const mockWellnessData: WellnessData[] = [
    mockWellnessEntry,
    {
      ...mockWellnessEntry,
      id: '2026-01-27',
      sleepScore: 78,
      fatigue: 4,
    },
    {
      ...mockWellnessEntry,
      id: '2026-01-28',
      sleepScore: 90,
      fatigue: 2,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    repository = new FileSystemWellnessRepository(basePath);
  });

  describe('constructor', () => {
    it('uses default base path when not provided', () => {
      const defaultRepo = new FileSystemWellnessRepository();
      const filePath = defaultRepo.getFilePath('2026-01-26');
      // Cross-platform: check for path components
      expect(filePath).toContain('data');
      expect(filePath).toContain('health');
      expect(filePath).toContain('wellness');
    });

    it('uses custom base path when provided', () => {
      const customRepo = new FileSystemWellnessRepository('custom/wellness/path');
      const filePath = customRepo.getFilePath('2026-01-26');
      // Cross-platform: check for path components
      expect(filePath).toContain('custom');
      expect(filePath).toContain('wellness');
      expect(filePath).toContain('path');
    });
  });

  describe('getFilePath', () => {
    it('returns correct file path for week start date', () => {
      const filePath = repository.getFilePath('2026-01-26');
      // Use toContain for cross-platform compatibility (Windows uses \ vs Unix /)
      expect(filePath).toContain('data');
      expect(filePath).toContain('health');
      expect(filePath).toContain('wellness');
      expect(filePath).toContain('2026-01-26_wellness.json');
    });

    it('generates unique paths for different weeks', () => {
      const path1 = repository.getFilePath('2026-01-26');
      const path2 = repository.getFilePath('2026-02-02');
      expect(path1).not.toBe(path2);
      expect(path1).toContain('2026-01-26_wellness.json');
      expect(path2).toContain('2026-02-02_wellness.json');
    });
  });

  describe('exists', () => {
    it('returns true when file exists', () => {
      vi.mocked(existsSync).mockReturnValue(true);

      const result = repository.exists('2026-01-26');

      expect(result).toBe(true);
      // Check that existsSync was called with a path containing expected components
      const calledPath = vi.mocked(existsSync).mock.calls[0][0] as string;
      expect(calledPath).toContain('2026-01-26_wellness.json');
    });

    it('returns false when file does not exist', () => {
      vi.mocked(existsSync).mockReturnValue(false);

      const result = repository.exists('2026-01-26');

      expect(result).toBe(false);
    });
  });

  describe('save', () => {
    it('creates directory recursively if needed', () => {
      vi.mocked(statSync).mockReturnValue({ size: 1000 } as any);

      repository.save(mockWellnessData, '2026-01-26');

      expect(mkdirSync).toHaveBeenCalled();
      const [dirPath, options] = vi.mocked(mkdirSync).mock.calls[0];
      // Cross-platform: check directory path contains expected components
      expect(dirPath).toContain('data');
      expect(dirPath).toContain('health');
      expect(dirPath).toContain('wellness');
      expect(options).toEqual({ recursive: true });
    });

    it('writes correctly formatted JSON file', () => {
      vi.mocked(statSync).mockReturnValue({ size: 1000 } as any);

      repository.save(mockWellnessData, '2026-01-26');

      expect(writeFileSync).toHaveBeenCalled();
      const [filePath, content, encoding] = vi.mocked(writeFileSync).mock.calls[0];
      expect(filePath).toContain('2026-01-26_wellness.json');
      expect(encoding).toBe('utf-8');

      // Verify JSON structure
      const parsed = JSON.parse(content as string) as WellnessDataFile;
      expect(parsed.week_start).toBe('2026-01-26');
      expect(parsed.count).toBe(3);
      expect(parsed.wellness).toHaveLength(3);
      expect(parsed.fetched_at).toBeDefined();
    });

    it('returns the file path after successful save', () => {
      vi.mocked(statSync).mockReturnValue({ size: 1000 } as any);

      const result = repository.save(mockWellnessData, '2026-01-26');

      expect(result).toContain('2026-01-26_wellness.json');
    });

    it('throws error when file size indicates write failure', () => {
      vi.mocked(statSync).mockReturnValue({ size: 5 } as any); // Below minimum

      expect(() => repository.save(mockWellnessData, '2026-01-26')).toThrow(
        /Failed to write wellness data.*file too small/
      );
    });

    it('handles empty wellness array', () => {
      vi.mocked(statSync).mockReturnValue({ size: 100 } as any);

      const result = repository.save([], '2026-01-26');

      expect(result).toContain('2026-01-26_wellness.json');
      const [, content] = vi.mocked(writeFileSync).mock.calls[0];
      const parsed = JSON.parse(content as string) as WellnessDataFile;
      expect(parsed.count).toBe(0);
      expect(parsed.wellness).toEqual([]);
    });

    it('includes fetched_at timestamp', () => {
      vi.mocked(statSync).mockReturnValue({ size: 1000 } as any);
      const beforeSave = new Date().toISOString();

      repository.save(mockWellnessData, '2026-01-26');

      const [, content] = vi.mocked(writeFileSync).mock.calls[0];
      const parsed = JSON.parse(content as string) as WellnessDataFile;
      const afterSave = new Date().toISOString();

      // fetched_at should be between beforeSave and afterSave
      expect(parsed.fetched_at >= beforeSave).toBe(true);
      expect(parsed.fetched_at <= afterSave).toBe(true);
    });
  });

  describe('load', () => {
    it('returns null when file does not exist', () => {
      vi.mocked(existsSync).mockReturnValue(false);

      const result = repository.load('2026-01-26');

      expect(result).toBeNull();
    });

    it('returns wellness array when file exists and is valid', () => {
      const fileContent: WellnessDataFile = {
        fetched_at: '2026-01-26T12:00:00.000Z',
        week_start: '2026-01-26',
        count: 3,
        wellness: mockWellnessData,
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(fileContent));

      const result = repository.load('2026-01-26');

      expect(result).toEqual(mockWellnessData);
      // Verify readFileSync was called with correct path (cross-platform)
      const calledPath = vi.mocked(readFileSync).mock.calls[0][0] as string;
      expect(calledPath).toContain('2026-01-26_wellness.json');
      expect(vi.mocked(readFileSync).mock.calls[0][1]).toBe('utf-8');
    });

    it('throws error for malformed JSON', () => {
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue('not valid json {{{');

      expect(() => repository.load('2026-01-26')).toThrow(/Failed to load wellness data/);
    });

    it('throws error when file read fails', () => {
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockImplementation(() => {
        throw new Error('Permission denied');
      });

      expect(() => repository.load('2026-01-26')).toThrow(/Failed to load wellness data/);
    });

    it('handles empty wellness array in file', () => {
      const fileContent: WellnessDataFile = {
        fetched_at: '2026-01-26T12:00:00.000Z',
        week_start: '2026-01-26',
        count: 0,
        wellness: [],
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(fileContent));

      const result = repository.load('2026-01-26');

      expect(result).toEqual([]);
    });
  });

  describe('wellness data integrity', () => {
    it('preserves all wellness fields through save/load cycle', () => {
      vi.mocked(statSync).mockReturnValue({ size: 2000 } as any);

      // Save
      repository.save([mockWellnessEntry], '2026-01-26');

      // Capture written content
      const [, writtenContent] = vi.mocked(writeFileSync).mock.calls[0];

      // Load
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(writtenContent as string);

      const loadedData = repository.load('2026-01-26');

      expect(loadedData).toHaveLength(1);
      const loadedEntry = loadedData![0];

      // Verify key wellness fields are preserved
      expect(loadedEntry.hrv).toBe(mockWellnessEntry.hrv);
      expect(loadedEntry.sleepScore).toBe(mockWellnessEntry.sleepScore);
      expect(loadedEntry.fatigue).toBe(mockWellnessEntry.fatigue);
      expect(loadedEntry.ctl).toBe(mockWellnessEntry.ctl);
      expect(loadedEntry.atl).toBe(mockWellnessEntry.atl);
      expect(loadedEntry.weight).toBe(mockWellnessEntry.weight);
      expect(loadedEntry.comments).toBe(mockWellnessEntry.comments);
    });

    it('handles null values in wellness data', () => {
      const wellnessWithNulls: WellnessData = {
        ...mockWellnessEntry,
        hrv: null,
        sleepScore: null,
        comments: null,
      };

      vi.mocked(statSync).mockReturnValue({ size: 1000 } as any);
      repository.save([wellnessWithNulls], '2026-01-26');

      const [, writtenContent] = vi.mocked(writeFileSync).mock.calls[0];
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(writtenContent as string);

      const loadedData = repository.load('2026-01-26');

      expect(loadedData![0].hrv).toBeNull();
      expect(loadedData![0].sleepScore).toBeNull();
      expect(loadedData![0].comments).toBeNull();
    });
  });

  describe('edge cases', () => {
    it('handles week with single day of data', () => {
      vi.mocked(statSync).mockReturnValue({ size: 500 } as any);

      repository.save([mockWellnessEntry], '2026-01-26');

      const [, content] = vi.mocked(writeFileSync).mock.calls[0];
      const parsed = JSON.parse(content as string) as WellnessDataFile;
      expect(parsed.count).toBe(1);
    });

    it('handles full week (7 days) of data', () => {
      const fullWeekData: WellnessData[] = [];
      for (let i = 0; i < 7; i++) {
        fullWeekData.push({
          ...mockWellnessEntry,
          id: `2026-01-${(26 + i).toString().padStart(2, '0')}`,
        });
      }

      vi.mocked(statSync).mockReturnValue({ size: 5000 } as any);

      repository.save(fullWeekData, '2026-01-26');

      const [, content] = vi.mocked(writeFileSync).mock.calls[0];
      const parsed = JSON.parse(content as string) as WellnessDataFile;
      expect(parsed.count).toBe(7);
      expect(parsed.wellness).toHaveLength(7);
    });
  });
});
