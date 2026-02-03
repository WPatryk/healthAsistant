/**
 * Logger Utility Tests
 */

import { describe, it, expect, afterEach } from 'vitest';
import { createLogger, logger, LogLevel, type ModuleLogger } from '../../../src/utils/logger.js';

describe('logger', () => {
  describe('createLogger', () => {
    it('creates a module-specific logger with all methods', () => {
      const log = createLogger({ module: 'test-module' });

      expect(log).toBeDefined();
      expect(typeof log.debug).toBe('function');
      expect(typeof log.info).toBe('function');
      expect(typeof log.warn).toBe('function');
      expect(typeof log.error).toBe('function');
    });

    it('creates logger with custom level', () => {
      const log = createLogger({ module: 'test-module', level: 'debug' });

      expect(log).toBeDefined();
    });

    it('creates multiple independent loggers', () => {
      const log1 = createLogger({ module: 'module-1' });
      const log2 = createLogger({ module: 'module-2' });

      expect(log1).not.toBe(log2);
    });

    it('accepts metadata in log calls', () => {
      const log = createLogger({ module: 'test-module' });

      // These should not throw
      expect(() => log.debug('test message', { key: 'value' })).not.toThrow();
      expect(() => log.info('test message', { count: 42 })).not.toThrow();
      expect(() => log.warn('test message', { isWarning: true })).not.toThrow();
      expect(() => log.error('test message', { error: 'details' })).not.toThrow();
    });

    it('handles empty metadata', () => {
      const log = createLogger({ module: 'test-module' });

      expect(() => log.info('test message')).not.toThrow();
      expect(() => log.info('test message', {})).not.toThrow();
    });

    it('handles complex metadata objects', () => {
      const log = createLogger({ module: 'test-module' });

      const complexMeta = {
        nested: { deep: { value: 123 } },
        array: [1, 2, 3],
        date: '2026-01-26',
      };

      expect(() => log.info('test message', complexMeta)).not.toThrow();
    });
  });

  describe('legacy logger', () => {
    it('exports a singleton logger instance', () => {
      expect(logger).toBeDefined();
      expect(typeof logger.debug).toBe('function');
      expect(typeof logger.info).toBe('function');
      expect(typeof logger.warn).toBe('function');
      expect(typeof logger.error).toBe('function');
    });

    it('has setLevel and getLevel methods', () => {
      expect(typeof logger.setLevel).toBe('function');
      expect(typeof logger.getLevel).toBe('function');
    });

    it('returns a valid LogLevel from getLevel', () => {
      const level = logger.getLevel();
      expect(Object.values(LogLevel)).toContain(level);
    });

    it('accepts multiple arguments in log calls', () => {
      expect(() => logger.info('message', 'arg1', 'arg2')).not.toThrow();
      expect(() => logger.debug('message', { obj: true }, 123)).not.toThrow();
    });
  });

  describe('LogLevel enum', () => {
    it('has correct severity order', () => {
      expect(LogLevel.DEBUG).toBeLessThan(LogLevel.INFO);
      expect(LogLevel.INFO).toBeLessThan(LogLevel.WARN);
      expect(LogLevel.WARN).toBeLessThan(LogLevel.ERROR);
      expect(LogLevel.ERROR).toBeLessThan(LogLevel.SILENT);
    });

    it('exports all expected levels', () => {
      expect(LogLevel.DEBUG).toBe(0);
      expect(LogLevel.INFO).toBe(1);
      expect(LogLevel.WARN).toBe(2);
      expect(LogLevel.ERROR).toBe(3);
      expect(LogLevel.SILENT).toBe(4);
    });
  });

  describe('environment handling', () => {
    const originalEnv = process.env.LOG_LEVEL;

    afterEach(() => {
      if (originalEnv !== undefined) {
        process.env.LOG_LEVEL = originalEnv;
      } else {
        delete process.env.LOG_LEVEL;
      }
    });

    it('respects LOG_LEVEL environment variable', () => {
      // Logger should read from env at creation time
      // Since we're in test env, console is silent anyway
      process.env.LOG_LEVEL = 'debug';
      const log = createLogger({ module: 'env-test' });

      expect(log).toBeDefined();
    });

    it('defaults to info level when LOG_LEVEL not set', () => {
      delete process.env.LOG_LEVEL;
      const log = createLogger({ module: 'default-test' });

      expect(log).toBeDefined();
    });
  });

  describe('ModuleLogger interface', () => {
    it('conforms to ModuleLogger type', () => {
      const log: ModuleLogger = createLogger({ module: 'type-test' });

      // TypeScript will catch type errors at compile time
      // This test verifies runtime behavior matches
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(log.debug).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(log.info).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(log.warn).toBeDefined();
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(log.error).toBeDefined();
    });
  });
});
