/**
 * Unit tests for api-error.ts
 *
 * Run with: npm test
 */

import { describe, it, expect } from 'vitest';
import { IntervalsApiError, ValidationError } from '../../../src/clients/api-error.js';

describe('IntervalsApiError', () => {
  describe('constructor', () => {
    it('should create error with message and status', () => {
      const error = new IntervalsApiError('Test error', 404);
      expect(error.message).toBe('Test error');
      expect(error.status).toBe(404);
      expect(error.name).toBe('IntervalsApiError');
    });

    it('should accept optional response and cause', () => {
      const cause = new Error('Original error');
      const error = new IntervalsApiError('Test error', 500, undefined, cause);
      expect(error.cause).toBe(cause);
    });

    it('should be instance of Error', () => {
      const error = new IntervalsApiError('Test', 404);
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(IntervalsApiError);
    });
  });

  describe('isNotFound', () => {
    it('should return true for 404 status', () => {
      const error = new IntervalsApiError('Not found', 404);
      expect(error.isNotFound()).toBe(true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Server error', 500);
      expect(error.isNotFound()).toBe(false);
    });
  });

  describe('isUnauthorized', () => {
    it('should return true for 401 status', () => {
      const error = new IntervalsApiError('Unauthorized', 401);
      expect(error.isUnauthorized()).toBe(true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Forbidden', 403);
      expect(error.isUnauthorized()).toBe(false);
    });
  });

  describe('isForbidden', () => {
    it('should return true for 403 status', () => {
      const error = new IntervalsApiError('Forbidden', 403);
      expect(error.isForbidden()).toBe(true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Not found', 404);
      expect(error.isForbidden()).toBe(false);
    });
  });

  describe('isRateLimited', () => {
    it('should return true for 429 status', () => {
      const error = new IntervalsApiError('Too many requests', 429);
      expect(error.isRateLimited()).toBe(true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Server error', 500);
      expect(error.isRateLimited()).toBe(false);
    });
  });

  describe('isServerError', () => {
    it('should return true for 5xx statuses', () => {
      expect(new IntervalsApiError('Error', 500).isServerError()).toBe(true);
      expect(new IntervalsApiError('Error', 503).isServerError()).toBe(true);
      expect(new IntervalsApiError('Error', 599).isServerError()).toBe(true);
    });

    it('should return false for non-5xx statuses', () => {
      expect(new IntervalsApiError('Error', 400).isServerError()).toBe(false);
      expect(new IntervalsApiError('Error', 404).isServerError()).toBe(false);
      expect(new IntervalsApiError('Error', 600).isServerError()).toBe(false);
    });
  });

  describe('isClientError', () => {
    it('should return true for 4xx statuses', () => {
      expect(new IntervalsApiError('Error', 400).isClientError()).toBe(true);
      expect(new IntervalsApiError('Error', 404).isClientError()).toBe(true);
      expect(new IntervalsApiError('Error', 499).isClientError()).toBe(true);
    });

    it('should return false for non-4xx statuses', () => {
      expect(new IntervalsApiError('Error', 200).isClientError()).toBe(false);
      expect(new IntervalsApiError('Error', 500).isClientError()).toBe(false);
    });
  });

  describe('getUserMessage', () => {
    it('should return user-friendly message for 404', () => {
      const error = new IntervalsApiError('Not found', 404);
      expect(error.getUserMessage()).toMatch(/not found/i);
    });

    it('should return user-friendly message for 401', () => {
      const error = new IntervalsApiError('Unauthorized', 401);
      expect(error.getUserMessage()).toMatch(/authentication/i);
    });

    it('should return user-friendly message for 403', () => {
      const error = new IntervalsApiError('Forbidden', 403);
      expect(error.getUserMessage()).toMatch(/permission/i);
    });

    it('should return user-friendly message for 429', () => {
      const error = new IntervalsApiError('Rate limited', 429);
      expect(error.getUserMessage()).toMatch(/rate limit/i);
    });

    it('should return user-friendly message for 500', () => {
      const error = new IntervalsApiError('Server error', 500);
      expect(error.getUserMessage()).toMatch(/server error/i);
    });

    it('should return original message for other errors', () => {
      const error = new IntervalsApiError('Custom error', 418);
      expect(error.getUserMessage()).toBe('Custom error');
    });
  });

  describe('toJSON', () => {
    it('should convert error to JSON', () => {
      const cause = new Error('Original error');
      const error = new IntervalsApiError('Test error', 404, undefined, cause);
      const json = error.toJSON();

      expect(json.name).toBe('IntervalsApiError');
      expect(json.message).toBe('Test error');
      expect(json.status).toBe(404);
      expect(json.cause).toBe('Original error');
      expect(typeof json.stack).toBe('string');
    });

    it('should handle missing cause', () => {
      const error = new IntervalsApiError('Test error', 404);
      const json = error.toJSON();
      expect(json.cause).toBeUndefined();
    });
  });
});

describe('ValidationError', () => {
  it('should create ValidationError with message, cause, context, and issues', () => {
    const cause = new Error('Schema parse failed');
    const issues = [{ code: 'invalid_type', path: ['id'], message: 'Expected string' }];
    const context = { endpoint: '/activities' };

    const error = new ValidationError('Validation error occurred', cause, context, issues);

    expect(error.name).toBe('ValidationError');
    expect(error.message).toBe('Validation error occurred');
    expect(error.cause).toBe(cause);
    expect(error.context).toEqual(context);
    expect(error.issues).toEqual(issues);
  });

  it('should be instance of Error and ValidationError', () => {
    const error = new ValidationError('Bad data');
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ValidationError);
  });

  it('should serialize properly in toJSON', () => {
    const cause = new Error('Inner failure');
    const issues = [{ path: ['restingHR'], message: 'Expected number' }];
    const context = { date: '2025-11-20' };

    const error = new ValidationError('Invalid wellness', cause, context, issues);
    const json = error.toJSON();

    expect(json.name).toBe('ValidationError');
    expect(json.message).toBe('Invalid wellness');
    expect(json.context).toEqual(context);
    expect(json.issues).toEqual(issues);
    expect(json.cause).toBe('Inner failure');
    expect(typeof json.stack).toBe('string');
  });
});
