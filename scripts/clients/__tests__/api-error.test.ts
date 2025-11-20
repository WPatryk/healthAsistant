/**
 * Unit tests for api-error.ts
 *
 * Run with: npm test
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { IntervalsApiError } from '../api-error.js';

describe('IntervalsApiError', () => {
  describe('constructor', () => {
    it('should create error with message and status', () => {
      const error = new IntervalsApiError('Test error', 404);
      assert.strictEqual(error.message, 'Test error');
      assert.strictEqual(error.status, 404);
      assert.strictEqual(error.name, 'IntervalsApiError');
    });

    it('should accept optional response and cause', () => {
      const cause = new Error('Original error');
      const error = new IntervalsApiError('Test error', 500, undefined, cause);
      assert.strictEqual(error.cause, cause);
    });

    it('should be instance of Error', () => {
      const error = new IntervalsApiError('Test', 404);
      assert.ok(error instanceof Error);
      assert.ok(error instanceof IntervalsApiError);
    });
  });

  describe('isNotFound', () => {
    it('should return true for 404 status', () => {
      const error = new IntervalsApiError('Not found', 404);
      assert.strictEqual(error.isNotFound(), true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Server error', 500);
      assert.strictEqual(error.isNotFound(), false);
    });
  });

  describe('isUnauthorized', () => {
    it('should return true for 401 status', () => {
      const error = new IntervalsApiError('Unauthorized', 401);
      assert.strictEqual(error.isUnauthorized(), true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Forbidden', 403);
      assert.strictEqual(error.isUnauthorized(), false);
    });
  });

  describe('isForbidden', () => {
    it('should return true for 403 status', () => {
      const error = new IntervalsApiError('Forbidden', 403);
      assert.strictEqual(error.isForbidden(), true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Not found', 404);
      assert.strictEqual(error.isForbidden(), false);
    });
  });

  describe('isRateLimited', () => {
    it('should return true for 429 status', () => {
      const error = new IntervalsApiError('Too many requests', 429);
      assert.strictEqual(error.isRateLimited(), true);
    });

    it('should return false for other statuses', () => {
      const error = new IntervalsApiError('Server error', 500);
      assert.strictEqual(error.isRateLimited(), false);
    });
  });

  describe('isServerError', () => {
    it('should return true for 5xx statuses', () => {
      assert.strictEqual(new IntervalsApiError('Error', 500).isServerError(), true);
      assert.strictEqual(new IntervalsApiError('Error', 503).isServerError(), true);
      assert.strictEqual(new IntervalsApiError('Error', 599).isServerError(), true);
    });

    it('should return false for non-5xx statuses', () => {
      assert.strictEqual(new IntervalsApiError('Error', 400).isServerError(), false);
      assert.strictEqual(new IntervalsApiError('Error', 404).isServerError(), false);
      assert.strictEqual(new IntervalsApiError('Error', 600).isServerError(), false);
    });
  });

  describe('isClientError', () => {
    it('should return true for 4xx statuses', () => {
      assert.strictEqual(new IntervalsApiError('Error', 400).isClientError(), true);
      assert.strictEqual(new IntervalsApiError('Error', 404).isClientError(), true);
      assert.strictEqual(new IntervalsApiError('Error', 499).isClientError(), true);
    });

    it('should return false for non-4xx statuses', () => {
      assert.strictEqual(new IntervalsApiError('Error', 200).isClientError(), false);
      assert.strictEqual(new IntervalsApiError('Error', 500).isClientError(), false);
    });
  });

  describe('getUserMessage', () => {
    it('should return user-friendly message for 404', () => {
      const error = new IntervalsApiError('Not found', 404);
      assert.match(error.getUserMessage(), /not found/i);
    });

    it('should return user-friendly message for 401', () => {
      const error = new IntervalsApiError('Unauthorized', 401);
      assert.match(error.getUserMessage(), /authentication/i);
    });

    it('should return user-friendly message for 403', () => {
      const error = new IntervalsApiError('Forbidden', 403);
      assert.match(error.getUserMessage(), /permission/i);
    });

    it('should return user-friendly message for 429', () => {
      const error = new IntervalsApiError('Rate limited', 429);
      assert.match(error.getUserMessage(), /rate limit/i);
    });

    it('should return user-friendly message for 500', () => {
      const error = new IntervalsApiError('Server error', 500);
      assert.match(error.getUserMessage(), /server error/i);
    });

    it('should return original message for other errors', () => {
      const error = new IntervalsApiError('Custom error', 418);
      assert.strictEqual(error.getUserMessage(), 'Custom error');
    });
  });

  describe('toJSON', () => {
    it('should convert error to JSON', () => {
      const cause = new Error('Original error');
      const error = new IntervalsApiError('Test error', 404, undefined, cause);
      const json = error.toJSON();

      assert.strictEqual(json.name, 'IntervalsApiError');
      assert.strictEqual(json.message, 'Test error');
      assert.strictEqual(json.status, 404);
      assert.strictEqual(json.cause, 'Original error');
      assert.ok(typeof json.stack === 'string');
    });

    it('should handle missing cause', () => {
      const error = new IntervalsApiError('Test error', 404);
      const json = error.toJSON();
      assert.strictEqual(json.cause, undefined);
    });
  });
});
