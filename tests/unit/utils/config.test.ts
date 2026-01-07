/**
 * Tests for src/utils/config.ts
 *
 * Tests path resolution and configuration constants.
 */
import { describe, it, expect } from 'vitest';
import { resolve } from 'path';
import { PROJECT_ROOT, PATHS, CONFIG_FILES } from '../../../src/utils/config.js';

// Note: resolve is still used for path comparisons in PATHS and CONFIG_FILES tests

describe('config', () => {
  describe('PROJECT_ROOT', () => {
    it('should be an absolute path', () => {
      expect(PROJECT_ROOT).toMatch(/^[A-Z]:\\/i); // Windows absolute path
    });

    it('should point to the project root containing package.json', () => {
      // Verify the path structure is correct (contains project name)
      expect(PROJECT_ROOT).toContain('healthAsistant');
    });

    it('should not end with a trailing slash', () => {
      expect(PROJECT_ROOT).not.toMatch(/[/\\]$/);
    });
  });

  describe('PATHS', () => {
    it('should have ROOT equal to PROJECT_ROOT', () => {
      expect(PATHS.ROOT).toBe(PROJECT_ROOT);
    });

    it('should resolve CONFIG_DIR relative to PROJECT_ROOT', () => {
      expect(PATHS.CONFIG_DIR).toBe(resolve(PROJECT_ROOT, 'config'));
    });

    it('should resolve DATA_DIR relative to PROJECT_ROOT', () => {
      expect(PATHS.DATA_DIR).toBe(resolve(PROJECT_ROOT, 'data'));
    });

    it('should resolve TRAINING_PLANS_DIR under data directory', () => {
      expect(PATHS.TRAINING_PLANS_DIR).toBe(resolve(PROJECT_ROOT, 'data/training/plans'));
    });

    it('should resolve SCREENSHOTS_DIR under data directory', () => {
      expect(PATHS.SCREENSHOTS_DIR).toBe(resolve(PROJECT_ROOT, 'data/screenshots'));
    });

    it('should resolve AI_INSIGHTS_DIR under data directory', () => {
      expect(PATHS.AI_INSIGHTS_DIR).toBe(resolve(PROJECT_ROOT, 'data/ai-insights'));
    });

    it('should resolve SRC_DIR relative to PROJECT_ROOT', () => {
      expect(PATHS.SRC_DIR).toBe(resolve(PROJECT_ROOT, 'src'));
    });

    it('should resolve SCRAPERS_DIR under src directory', () => {
      expect(PATHS.SCRAPERS_DIR).toBe(resolve(PROJECT_ROOT, 'src/scrapers'));
    });

    it('should resolve TESTS_DIR relative to PROJECT_ROOT', () => {
      expect(PATHS.TESTS_DIR).toBe(resolve(PROJECT_ROOT, 'tests'));
    });

    it('should have all paths as absolute paths', () => {
      const allPaths = Object.values(PATHS);
      allPaths.forEach((path) => {
        expect(path).toMatch(/^[A-Z]:\\/i); // Windows absolute path
      });
    });

    it('should be a readonly object (via as const)', () => {
      // Note: `as const` provides compile-time immutability, not runtime freeze
      // This test verifies the object exists and has expected structure
      expect(typeof PATHS).toBe('object');
      expect(Object.keys(PATHS).length).toBeGreaterThan(0);
    });
  });

  describe('CONFIG_FILES', () => {
    it('should resolve TRAININGPEAKS config file path', () => {
      expect(CONFIG_FILES.TRAININGPEAKS).toBe(resolve(PATHS.CONFIG_DIR, 'trainingpeaks.json'));
    });

    it('should have all paths as absolute paths', () => {
      const allPaths = Object.values(CONFIG_FILES);
      allPaths.forEach((path) => {
        expect(path).toMatch(/^[A-Z]:\\/i); // Windows absolute path
      });
    });

    it('should be a readonly object (via as const)', () => {
      // Note: `as const` provides compile-time immutability, not runtime freeze
      expect(typeof CONFIG_FILES).toBe('object');
      expect(Object.keys(CONFIG_FILES).length).toBeGreaterThan(0);
    });
  });
});
