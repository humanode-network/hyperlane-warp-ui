import type { IToken } from '@humanode-hyperlane/sdk';
import { ProtocolType } from '@humanode-hyperlane/utils';
import { type Address, type PublicClient, parseAbi, zeroAddress } from 'viem';

import { logger } from '../../utils/logger';

// A route may be rate limited in each direction: by a RateLimitedHook on the origin router,
// for what leaves, and by a RateLimitedIsm on the destination router, for what arrives. Each
// is the router's own hook or ISM, or a member of its aggregation. The SDK checks the limits
// of xERC20 and fiat tokens only, so a transfer above what such a limiter lets through fails
// at the gas estimation with an error that does not say why.
const abi = parseAbi([
  'function hook() view returns (address)',
  'function hooks(bytes) view returns (address[])',
  'function interchainSecurityModule() view returns (address)',
  'function modulesAndThreshold(bytes) view returns (address[], uint8)',
  'function calculateCurrentLevel() view returns (uint256)',
]);

type Client = Pick<PublicClient, 'readContract'>;

// The router's own hook or ISM, or the members of its aggregation.
async function hookOrIsmMembers(
  client: Client,
  router: Address,
  getter: 'hook' | 'interchainSecurityModule',
): Promise<readonly Address[]> {
  const target = await client.readContract({ address: router, abi, functionName: getter });
  if (target === zeroAddress) return [];
  const members = await (
    getter === 'hook'
      ? client.readContract({ address: target, abi, functionName: 'hooks', args: ['0x'] })
      : client
          .readContract({ address: target, abi, functionName: 'modulesAndThreshold', args: ['0x'] })
          .then(([modules]) => modules)
  ).catch(() => null);
  return members ?? [target];
}

// What each rate limiter among the contracts lets through now. A contract with no
// calculateCurrentLevel() (an IGP, a multisig, a pausable ISM) reverts, and is left out.
async function rateLimiterLevels(client: Client, contracts: readonly Address[]): Promise<bigint[]> {
  const levels = await Promise.all(
    contracts.map((address) =>
      client
        .readContract({ address, abi, functionName: 'calculateCurrentLevel' })
        .catch(() => null),
    ),
  );
  return levels.filter((level): level is bigint => level !== null);
}

function scaleDecimals(amount: bigint, from: number, to: number): bigint {
  if (to >= from) return amount * 10n ** BigInt(to - from);
  return amount / 10n ** BigInt(from - to);
}

/**
 * Reads what the route's rate limiters let through now, in the origin token's smallest unit:
 * the lower of the origin router's limit on what leaves and the destination router's limit on
 * what arrives. A limiter refills over a day up to its capacity, so this grows with time.
 * Returns null when the route has no rate limiter, is not EVM on both sides, or cannot be read:
 * the transfer is then left to the contracts.
 */
export async function readRouteRateLimitRemaining(
  multiProvider: { getViemProvider(chain: string): Client },
  originToken: IToken,
  destinationToken: IToken,
): Promise<bigint | null> {
  if (
    originToken.protocol !== ProtocolType.Ethereum ||
    destinationToken.protocol !== ProtocolType.Ethereum
  )
    return null;
  try {
    const origin = multiProvider.getViemProvider(originToken.chainName);
    const destination = multiProvider.getViemProvider(destinationToken.chainName);
    const [leaving, arriving] = await Promise.all([
      hookOrIsmMembers(origin, originToken.addressOrDenom as Address, 'hook').then((members) =>
        rateLimiterLevels(origin, members),
      ),
      hookOrIsmMembers(
        destination,
        destinationToken.addressOrDenom as Address,
        'interchainSecurityModule',
      )
        .then((members) => rateLimiterLevels(destination, members))
        .then((levels) =>
          levels.map((level) =>
            scaleDecimals(level, destinationToken.decimals, originToken.decimals),
          ),
        ),
    ]);
    const levels = [...leaving, ...arriving];
    if (!levels.length) return null;
    return levels.reduce((lowest, level) => (level < lowest ? level : lowest));
  } catch (error) {
    logger.warn('Failed to read the rate limit of the route', error);
    return null;
  }
}

const SHOWN_DECIMALS = 6;

/** The amount in whole tokens, cut (never rounded up) to six decimals. */
export function formatRateLimitAmount(amount: bigint, decimals: number): string {
  const cut = decimals > SHOWN_DECIMALS ? 10n ** BigInt(decimals - SHOWN_DECIMALS) : 1n;
  const shownDecimals = Math.min(decimals, SHOWN_DECIMALS);
  const units = amount / cut;
  const whole = units / 10n ** BigInt(shownDecimals);
  const fraction = (units % 10n ** BigInt(shownDecimals))
    .toString()
    .padStart(shownDecimals, '0')
    .replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : `${whole}`;
}
