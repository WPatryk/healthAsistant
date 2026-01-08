/**
 * Tests for src/utils/credentials.ts
 *
 * Tests credential loading from environment variables and config files.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'fs';

// Mock fs module
vi.mock('fs', () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}));

// Mock dotenv to prevent actual .env loading
vi.mock('dotenv', () => ({
  config: vi.fn(),
}));

// Store original env
const originalEnv = { ...process.env };

describe('credentials', () => {
  beforeEach(() => {
    // Clear all mocks
    vi.clearAllMocks();

    // Reset environment variables
    delete process.env.TRAININGPEAKS_USERNAME;
    delete process.env.TRAININGPEAKS_PASSWORD;
    delete process.env.TRAININGPEAKS_BASE_URL;
    delete process.env.TRAININGPEAKS_CALENDAR_URL;
  });

  afterEach(() => {
    // Restore original environment
    process.env = { ...originalEnv };
  });

  describe('loadTrainingPeaksCredentials', () => {
    it('should load credentials from environment variables when present', async () => {
      // Set environment variables
      process.env.TRAININGPEAKS_USERNAME = 'testuser';
      process.env.TRAININGPEAKS_PASSWORD = 'testpass';

      // Re-import to get fresh module with new env
      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      const credentials = loadTrainingPeaksCredentials();

      expect(credentials.username).toBe('testuser');
      expect(credentials.password).toBe('testpass');
      expect(credentials.base_url).toBe('https://app.trainingpeaks.com');
      expect(credentials.calendar_url).toBe('https://app.trainingpeaks.com/#calendar');
    });

    it('should use custom URLs from environment when provided', async () => {
      process.env.TRAININGPEAKS_USERNAME = 'testuser';
      process.env.TRAININGPEAKS_PASSWORD = 'testpass';
      process.env.TRAININGPEAKS_BASE_URL = 'https://custom.trainingpeaks.com';
      process.env.TRAININGPEAKS_CALENDAR_URL = 'https://custom.trainingpeaks.com/calendar';

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      const credentials = loadTrainingPeaksCredentials();

      expect(credentials.base_url).toBe('https://custom.trainingpeaks.com');
      expect(credentials.calendar_url).toBe('https://custom.trainingpeaks.com/calendar');
    });

    it('should fall back to config file when env vars not present', async () => {
      const mockConfig = {
        username: 'fileuser',
        password: 'filepass',
        base_url: 'https://app.trainingpeaks.com',
        calendar_url: 'https://app.trainingpeaks.com/#calendar',
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(mockConfig));

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      const credentials = loadTrainingPeaksCredentials();

      expect(credentials.username).toBe('fileuser');
      expect(credentials.password).toBe('filepass');
    });

    it('should throw error when no credentials available', async () => {
      vi.mocked(existsSync).mockReturnValue(false);

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(() => loadTrainingPeaksCredentials()).toThrow('TrainingPeaks credentials not found');
    });

    it('should throw error when config file has invalid JSON', async () => {
      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue('invalid json {');

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(() => loadTrainingPeaksCredentials()).toThrow('Failed to parse credentials file');
    });

    it('should throw error when credentials fail validation', async () => {
      const invalidConfig = {
        username: '', // Empty - should fail validation
        password: 'pass',
        base_url: 'https://app.trainingpeaks.com',
        calendar_url: 'https://app.trainingpeaks.com/#calendar',
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(invalidConfig));

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(() => loadTrainingPeaksCredentials()).toThrow('Invalid credentials');
    });

    it('should throw error when URL is invalid', async () => {
      const invalidConfig = {
        username: 'user',
        password: 'pass',
        base_url: 'not-a-url', // Invalid URL
        calendar_url: 'https://app.trainingpeaks.com/#calendar',
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(invalidConfig));

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(() => loadTrainingPeaksCredentials()).toThrow('Invalid credentials');
    });

    it('should prioritize environment variables over config file', async () => {
      // Set both env vars and mock config file
      process.env.TRAININGPEAKS_USERNAME = 'envuser';
      process.env.TRAININGPEAKS_PASSWORD = 'envpass';

      const mockConfig = {
        username: 'fileuser',
        password: 'filepass',
        base_url: 'https://app.trainingpeaks.com',
        calendar_url: 'https://app.trainingpeaks.com/#calendar',
      };

      vi.mocked(existsSync).mockReturnValue(true);
      vi.mocked(readFileSync).mockReturnValue(JSON.stringify(mockConfig));

      vi.resetModules();
      const { loadTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      const credentials = loadTrainingPeaksCredentials();

      // Should use env vars, not file
      expect(credentials.username).toBe('envuser');
      expect(credentials.password).toBe('envpass');
    });
  });

  describe('hasTrainingPeaksCredentials', () => {
    it('should return true when environment variables are set', async () => {
      process.env.TRAININGPEAKS_USERNAME = 'testuser';
      process.env.TRAININGPEAKS_PASSWORD = 'testpass';

      vi.resetModules();
      const { hasTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(hasTrainingPeaksCredentials()).toBe(true);
    });

    it('should return true when config file exists', async () => {
      vi.mocked(existsSync).mockReturnValue(true);

      vi.resetModules();
      const { hasTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(hasTrainingPeaksCredentials()).toBe(true);
    });

    it('should return false when no credentials available', async () => {
      vi.mocked(existsSync).mockReturnValue(false);

      vi.resetModules();
      const { hasTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(hasTrainingPeaksCredentials()).toBe(false);
    });

    it('should return true if only username env var is missing but file exists', async () => {
      process.env.TRAININGPEAKS_PASSWORD = 'testpass';
      vi.mocked(existsSync).mockReturnValue(true);

      vi.resetModules();
      const { hasTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      // Should return true because file exists
      expect(hasTrainingPeaksCredentials()).toBe(true);
    });

    it('should return false if only username is set (incomplete env vars) and no file', async () => {
      process.env.TRAININGPEAKS_USERNAME = 'testuser';
      // No password
      vi.mocked(existsSync).mockReturnValue(false);

      vi.resetModules();
      const { hasTrainingPeaksCredentials } = await import('../../../src/utils/credentials.js');

      expect(hasTrainingPeaksCredentials()).toBe(false);
    });
  });
});
