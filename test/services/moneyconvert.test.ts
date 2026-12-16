import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMoneyConvertProvider, MONEYCONVERT_URL } from '../../src/services/moneyconvert.js';
import { API_RESPONSE, RATE_TABLE } from '../fixtures/rates.js';

const TTL_MS = 5 * 60 * 1000;

/** A `fetch` that answers every call with a fresh copy of `body`. */
const fetchAnswering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => Response.json(body, { status }));

describe('createMoneyConvertProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the rates from the API', async () => {
    const fetch = fetchAnswering(API_RESPONSE);
    const provider = createMoneyConvertProvider({ fetch });
    await expect(provider.getRates()).resolves.toEqual(RATE_TABLE);
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch.mock.calls[0]?.[0]).toBe(MONEYCONVERT_URL);
    expect(fetch.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('uses the global fetch and the real clock by default', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(API_RESPONSE));
    await expect(createMoneyConvertProvider().getRates()).resolves.toEqual(RATE_TABLE);
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('serves the cached table until it expires', async () => {
    let time = 1_000_000;
    const fetch = fetchAnswering(API_RESPONSE);
    const provider = createMoneyConvertProvider({ fetch, now: () => time, url: 'https://x.test/' });
    await provider.getRates();
    time += TTL_MS - 1;
    await provider.getRates();
    expect(fetch).toHaveBeenCalledOnce();
    time += 1;
    await provider.getRates();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1]?.[0]).toBe('https://x.test/');
  });

  it('honours a custom ttl', async () => {
    let time = 0;
    const fetch = fetchAnswering(API_RESPONSE);
    const provider = createMoneyConvertProvider({ fetch, now: () => time, ttlMs: 10 });
    await provider.getRates();
    time = 10;
    await provider.getRates();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    [
      'the network fails',
      async () => Promise.reject(new TypeError('fetch failed')),
      'fetch failed',
    ],
    ['the API answers with an error', async () => Response.json({}, { status: 503 }), 'HTTP 503'],
    ['the body is not JSON', async () => new Response('<html>'), 'SyntaxError'],
    [
      'the body has another shape',
      async () => Response.json({ base: 'USD', ts: 'now', rates: { EUR: 0 } }),
      'unexpected response format',
    ],
  ])('fails with RATES_UNAVAILABLE when %s', async (_case, answer, reason) => {
    const provider = createMoneyConvertProvider({ fetch: vi.fn<typeof fetch>(answer) });
    const failure = provider.getRates();
    await expect(failure).rejects.toThrow(/^RATES_UNAVAILABLE: No se han podido obtener/);
    await expect(failure).rejects.toThrow(reason);
  });

  it('keeps serving the previous table when a refresh fails', async () => {
    let time = 0;
    const fetch = fetchAnswering(API_RESPONSE);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const provider = createMoneyConvertProvider({ fetch, now: () => time });
    await provider.getRates();
    time = TTL_MS;
    fetch.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(provider.getRates()).resolves.toEqual(RATE_TABLE);
    expect(log).toHaveBeenCalledOnce();
    // The failed refresh did not renew the cache: the next call tries again.
    await provider.getRates();
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});
