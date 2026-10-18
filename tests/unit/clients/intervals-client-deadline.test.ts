import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEventListeners } from 'node:events';
import { IntervalsApiClient } from '../../../src/clients/intervals-client.js';

const DEADLINE_MS = 30_000;
const RETRY_DELAY_MS = 2_000;
const ATTEMPTS = 3;
const event = {
  id: 'deadline-event',
  athlete_id: 'deadline-athlete',
  start_date_local: '2026-01-05T08:00:00',
  category: 'WORKOUT' as const,
  type: 'Run',
  name: 'Deadline fixture',
};

const operations = [
  {
    method: 'GET',
    run: (client: IntervalsApiClient) => client.getEvents('2026-01-05', '2026-01-11'),
    payload: [event],
  },
  {
    method: 'POST',
    run: (client: IntervalsApiClient) => client.createEvent(event),
    payload: event,
  },
  {
    method: 'PUT',
    run: (client: IntervalsApiClient) => client.updateEvent('deadline-event', { name: 'Updated' }),
    payload: event,
  },
  {
    method: 'DELETE',
    run: (client: IntervalsApiClient) => client.deleteEvent('deadline-event'),
    payload: event,
  },
];

describe.each(operations)('$method request deadline', ({ method, run, payload }) => {
  let client: IntervalsApiClient;
  const mockFetch = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', mockFetch);
    client = new IntervalsApiClient({
      api_key: 'dummy-key',
      athlete_id: 'deadline-athlete',
      base_url: 'http://localhost',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each(['headers', 'json body', 'error body'])(
    'cancels stalled %s within the same attempt deadline and releases resources',
    async (stage) => {
      const signals: AbortSignal[] = [];
      const abortReasons: unknown[] = [];
      mockFetch.mockImplementation(async (_url, init) => {
        const signal = init?.signal;
        if (!signal) return Promise.reject(new Error('Missing cancellation signal'));
        signals.push(signal);
        const stalled = () =>
          new Promise<never>((_resolve, reject) => {
            const onAbort = () => {
              abortReasons.push(signal.reason);
              signal.removeEventListener('abort', onAbort);
              reject(new DOMException('Transport aborted', 'AbortError'));
            };
            signal.addEventListener('abort', onAbort);
          });
        if (stage === 'headers') return stalled();
        await new Promise((resolve) => setTimeout(resolve, DEADLINE_MS / 2));
        return Promise.resolve(
          new Response(
            new ReadableStream({
              start(controller) {
                signal.addEventListener('abort', function onAbort() {
                  abortReasons.push(signal.reason);
                  signal.removeEventListener('abort', onAbort);
                  controller.error(new DOMException('Transport aborted', 'AbortError'));
                });
              },
            }),
            { status: stage === 'error body' ? 500 : 200 }
          )
        );
      });

      const outcome = run(client).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(DEADLINE_MS - 1);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(signals[0]?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(signals[0]?.aborted).toBe(true);
      await vi.advanceTimersByTimeAsync(
        RETRY_DELAY_MS + DEADLINE_MS + RETRY_DELAY_MS * 2 + DEADLINE_MS
      );
      const error: unknown = await outcome;
      expect(error).toBeInstanceOf(Error);
      if (!(error instanceof Error)) throw new Error('Expected a timeout error');
      expect(error.message).toBe('Request timed out after 30000ms');
      expect(error.cause).toBe(abortReasons[2]);
      expect(error.cause).toBeInstanceOf(DOMException);
      if (!(error.cause instanceof DOMException)) throw new Error('Expected timeout cause');
      expect(error.cause.name).toBe('TimeoutError');
      expect(mockFetch).toHaveBeenCalledTimes(ATTEMPTS);
      expect(signals.every((signal) => signal.aborted)).toBe(true);
      expect(signals.every((signal) => getEventListeners(signal, 'abort').length === 0)).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    }
  );

  it('releases the deadline after body success without later cancellation', async () => {
    mockFetch.mockResolvedValue(new Response(JSON.stringify(payload)));
    await run(client);
    expect(mockFetch.mock.calls[0]?.[1]?.method).toBe(method);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(DEADLINE_MS);
    expect(mockFetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('keeps structured rejection details and clears its deadline without retrying authentication failures', async () => {
    mockFetch.mockResolvedValue(
      new Response('Denied fixture', { status: 401, statusText: 'Unauthorized' })
    );
    await expect(run(client)).rejects.toMatchObject({
      name: 'IntervalsApiError',
      status: 401,
      context: { errorText: 'Denied fixture' },
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(DEADLINE_MS);
    expect(mockFetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
  });

  it('preserves transport failures and clears every attempt deadline', async () => {
    const failure = new Error('Connection reset fixture');
    mockFetch.mockRejectedValue(failure);
    const outcome = run(client).catch((error: unknown) => error);
    await vi.runAllTimersAsync();
    expect(await outcome).toBe(failure);
    expect(mockFetch).toHaveBeenCalledTimes(ATTEMPTS);
    expect(vi.getTimerCount()).toBe(0);
    expect(mockFetch.mock.calls.every(([, init]) => !init?.signal?.aborted)).toBe(true);
  });

  it('clears deadlines when body decoding fails', async () => {
    mockFetch.mockImplementation(() => Promise.resolve(new Response('{')));
    const outcome = run(client).catch((error: unknown) => error);
    await vi.runAllTimersAsync();
    expect(await outcome).toBeInstanceOf(SyntaxError);
    expect(mockFetch).toHaveBeenCalledTimes(ATTEMPTS);
    expect(vi.getTimerCount()).toBe(0);
    expect(mockFetch.mock.calls.every(([, init]) => !init?.signal?.aborted)).toBe(true);
  });
});

it('preserves empty delete responses and releases the deadline', async () => {
  vi.useFakeTimers();
  const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', mockFetch);
  try {
    const client = new IntervalsApiClient({
      api_key: 'dummy-key',
      athlete_id: 'deadline-athlete',
      base_url: 'http://localhost',
    });
    await expect(client.deleteEvent('deadline-event')).resolves.toBeUndefined();
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
