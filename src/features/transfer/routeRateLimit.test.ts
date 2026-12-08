import { ProtocolType } from '@humanode-hyperlane/utils';
import { describe, expect, test, vi } from 'vitest';

import { formatRateLimitAmount, readRouteRateLimitRemaining } from './routeRateLimit';

const ZERO = '0x0000000000000000000000000000000000000000';
const ROUTER_A = '0x00000000000000000000000000000000000000a1';
const ROUTER_B = '0x00000000000000000000000000000000000000b1';
const AGG_HOOK = '0x00000000000000000000000000000000000000a2';
const LIMIT_HOOK = '0x00000000000000000000000000000000000000a3';
const IGP = '0x00000000000000000000000000000000000000a4';
const AGG_ISM = '0x00000000000000000000000000000000000000b2';
const MULTISIG = '0x00000000000000000000000000000000000000b3';
const LIMIT_ISM = '0x00000000000000000000000000000000000000b4';

// A chain's contracts as `address.function` -> value; a missing entry reverts, like a contract
// without that function.
function client(state: Record<string, unknown>) {
  return {
    readContract: vi.fn(async ({ address, functionName }: any) => {
      const key = `${address}.${functionName}`;
      if (!(key in state)) throw new Error(`execution reverted: ${key}`);
      return state[key];
    }),
  };
}

const token = (chainName: string, addressOrDenom: string, decimals = 18, protocol = 'ethereum') =>
  ({ chainName, addressOrDenom, decimals, protocol }) as any;

function setup(originState: Record<string, unknown>, destinationState: Record<string, unknown>) {
  const origin = client(originState);
  const destination = client(destinationState);
  const multiProvider = {
    getViemProvider: (chain: string) => (chain === 'a' ? origin : destination),
  } as any;
  return { multiProvider, origin, destination };
}

const bridgeOrigin = (level: bigint) => ({
  [`${ROUTER_A}.hook`]: AGG_HOOK,
  [`${AGG_HOOK}.hooks`]: [IGP, LIMIT_HOOK],
  [`${LIMIT_HOOK}.calculateCurrentLevel`]: level,
});
const bridgeDestination = (level: bigint) => ({
  [`${ROUTER_B}.interchainSecurityModule`]: AGG_ISM,
  [`${AGG_ISM}.modulesAndThreshold`]: [[MULTISIG, LIMIT_ISM], 2],
  [`${LIMIT_ISM}.calculateCurrentLevel`]: level,
});

describe('readRouteRateLimitRemaining', () => {
  test('the lower of the outbound hook and the inbound ISM', async () => {
    const outLow = setup(bridgeOrigin(100n), bridgeDestination(250n));
    expect(
      await readRouteRateLimitRemaining(
        outLow.multiProvider,
        token('a', ROUTER_A),
        token('b', ROUTER_B),
      ),
    ).toBe(100n);
    const inLow = setup(bridgeOrigin(300n), bridgeDestination(250n));
    expect(
      await readRouteRateLimitRemaining(
        inLow.multiProvider,
        token('a', ROUTER_A),
        token('b', ROUTER_B),
      ),
    ).toBe(250n);
  });

  test('a limiter set directly on the router, without an aggregation', async () => {
    const { multiProvider } = setup(
      { [`${ROUTER_A}.hook`]: LIMIT_HOOK, [`${LIMIT_HOOK}.calculateCurrentLevel`]: 7n },
      { [`${ROUTER_B}.interchainSecurityModule`]: MULTISIG },
    );
    expect(
      await readRouteRateLimitRemaining(multiProvider, token('a', ROUTER_A), token('b', ROUTER_B)),
    ).toBe(7n);
  });

  test('the inbound limit is converted to the origin token decimals', async () => {
    const { multiProvider } = setup(bridgeOrigin(10n ** 30n), bridgeDestination(5_000_000n));
    expect(
      await readRouteRateLimitRemaining(
        multiProvider,
        token('a', ROUTER_A, 18),
        token('b', ROUTER_B, 6),
      ),
    ).toBe(5n * 10n ** 18n);
  });

  test('no rate limiter on the route: null', async () => {
    const { multiProvider } = setup(
      { [`${ROUTER_A}.hook`]: ZERO },
      { [`${ROUTER_B}.interchainSecurityModule`]: ZERO },
    );
    expect(
      await readRouteRateLimitRemaining(multiProvider, token('a', ROUTER_A), token('b', ROUTER_B)),
    ).toBeNull();
  });

  test('the router cannot be read: null, the transfer is left to the contracts', async () => {
    const { multiProvider } = setup({}, {});
    expect(
      await readRouteRateLimitRemaining(multiProvider, token('a', ROUTER_A), token('b', ROUTER_B)),
    ).toBeNull();
  });

  test('a non-EVM side: null, nothing is read', async () => {
    const { multiProvider, origin } = setup(bridgeOrigin(1n), bridgeDestination(1n));
    expect(
      await readRouteRateLimitRemaining(
        multiProvider,
        token('a', ROUTER_A),
        token('b', ROUTER_B, 9, ProtocolType.Sealevel),
      ),
    ).toBeNull();
    expect(origin.readContract).not.toHaveBeenCalled();
  });
});

describe('formatRateLimitAmount', () => {
  test('whole tokens, cut to six decimals and never rounded up', () => {
    expect(formatRateLimitAmount(361006944444444444568940n, 18)).toBe('361006.944444');
    expect(formatRateLimitAmount(59203726546032000n, 18)).toBe('0.059203');
    expect(formatRateLimitAmount(999999999999999999n, 18)).toBe('0.999999');
  });

  test('no trailing zeros, and no point for a whole amount', () => {
    expect(formatRateLimitAmount(500083200n, 6)).toBe('500.0832');
    expect(formatRateLimitAmount(5000000n, 6)).toBe('5');
    expect(formatRateLimitAmount(0n, 18)).toBe('0');
  });

  test('a token of fewer than six decimals', () => {
    expect(formatRateLimitAmount(1250n, 2)).toBe('12.5');
  });
});
