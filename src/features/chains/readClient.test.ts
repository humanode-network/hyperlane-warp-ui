import { type ChainMetadata, ProviderType } from '@humanode-hyperlane/sdk';
import { ProtocolType } from '@humanode-hyperlane/utils';
import { parseAbi } from 'viem';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { SEND_METHODS, readViemProviderBuilder } from './readClient';

const FIRST = 'https://first.example';
const SECOND = 'https://second.example';
const THIRD = 'https://third.example';

const metadata = {
  name: 'base',
  chainId: 8453,
  domainId: 8453,
  protocol: ProtocolType.Ethereum,
  rpcUrls: [{ http: FIRST }, { http: SECOND }, { http: THIRD }],
} as ChainMetadata;

type Answer = (body: { method: string }) => Response | Promise<Response>;

const rpcResult = (result: unknown) => () =>
  new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result }), {
    headers: { 'Content-Type': 'application/json' },
  });
const rpcError = (code: number, message: string) => () =>
  new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code, message } }), {
    headers: { 'Content-Type': 'application/json' },
  });
const httpStatus = (status: number) => () => new Response('', { status });
const networkFailure = () => Promise.reject(new TypeError('Failed to fetch'));

/** Serves each endpoint by its answer and records which URLs were asked, in order. */
function serve(answers: Record<string, Answer>) {
  const asked: { url: string; method: string }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = (input instanceof Request ? input.url : input.toString()).replace(/\/$/, '');
      const bodyText = input instanceof Request ? await input.clone().text() : init?.body;
      const body = JSON.parse(bodyText as string);
      asked.push({ url, method: body.method });
      return answers[url](body);
    }),
  );
  return asked;
}

const client = () => readViemProviderBuilder(metadata).provider;
const urlsAsked = (asked: { url: string }[]) => asked.map(({ url }) => url);

describe('readViemProviderBuilder', () => {
  beforeEach(() => vi.useRealTimers());
  afterEach(() => vi.unstubAllGlobals());

  test('builds a viem provider of the chain', () => {
    const provider = readViemProviderBuilder(metadata);
    expect(provider.type).toBe(ProviderType.Viem);
    expect(provider.provider.chain?.id).toBe(8453);
  });

  test('refuses a chain with no RPC URL', () => {
    expect(() => readViemProviderBuilder({ ...metadata, rpcUrls: [] })).toThrow('No RPC URLs');
  });

  test('asks the first endpoint only while it answers', async () => {
    const asked = serve({ [FIRST]: rpcResult('0x10') });
    expect(await client().getBlockNumber({ cacheTime: 0 })).toBe(16n);
    expect(urlsAsked(asked)).toEqual([FIRST]);
  });

  test('moves to the next endpoint past a network failure, a rate limit and a server error', async () => {
    for (const failure of [networkFailure, httpStatus(429), httpStatus(503)]) {
      const asked = serve({ [FIRST]: failure, [SECOND]: rpcResult('0x10') });
      expect(await client().getBlockNumber({ cacheTime: 0 })).toBe(16n);
      expect(urlsAsked(asked)).toEqual([FIRST, SECOND]);
    }
  });

  test('takes a revert for the answer and asks no other endpoint', async () => {
    const asked = serve({
      [FIRST]: rpcError(3, 'execution reverted'),
      [SECOND]: rpcResult('0x'),
      [THIRD]: rpcResult('0x'),
    });
    await expect(
      client().readContract({
        address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
        abi: parseAbi(['function token0() view returns (address)']),
        functionName: 'token0',
      }),
    ).rejects.toThrow(/reverted/);
    expect(urlsAsked(asked)).toEqual([FIRST]);
  });

  test('gives up after two passes over the endpoints', async () => {
    const asked = serve({
      [FIRST]: networkFailure,
      [SECOND]: networkFailure,
      [THIRD]: networkFailure,
    });
    await expect(client().getBlockNumber({ cacheTime: 0 })).rejects.toThrow();
    expect(urlsAsked(asked)).toEqual([FIRST, SECOND, THIRD, FIRST, SECOND, THIRD]);
  });

  test.each(SEND_METHODS)('refuses %s and sends nothing to any endpoint', async (method) => {
    const asked = serve({
      [FIRST]: rpcResult('0x00'),
      [SECOND]: rpcResult('0x00'),
      [THIRD]: rpcResult('0x00'),
    });
    await expect(
      client().request({ method, params: ['0x02'] } as Parameters<
        ReturnType<typeof client>['request']
      >[0]),
    ).rejects.toThrow(/not supported/i);
    expect(asked).toEqual([]);
  });
});
