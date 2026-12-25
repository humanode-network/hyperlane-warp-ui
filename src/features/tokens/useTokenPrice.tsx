import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { logger } from '../../utils/logger';
import { useStore } from '../store';
import {
  LpPrices,
  computeLpPrices,
  detectLpPairs,
  fetchLpPairStates,
  getLpCandidates,
} from './lpTokens';

const PRICE_STALE_TIME = 300_000; // 5 min

const NO_PRICES: Record<string, number> = {};

type CoinGeckoResponse = Record<string, { usd: number }>;

/** Fetch USD prices from CoinGecko for one or more coinGeckoIds. */
export async function fetchPrices(ids: string[]): Promise<Record<string, number>> {
  if (ids.length === 0) return {};
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(',')}&vs_currencies=usd`,
    );
    if (!res.ok) {
      logger.warn(`CoinGecko API error: ${res.status} ${res.statusText}`);
      return {};
    }
    const data: CoinGeckoResponse = await res.json();
    const result: Record<string, number> = {};
    for (const [id, priceData] of Object.entries(data)) {
      if (priceData?.usd != null) result[id] = priceData.usd;
    }
    return result;
  } catch (error) {
    logger.warn('Failed to fetch token prices', error);
    return {};
  }
}

/**
 * USD prices of the LP tokens among the routes' tokens, by token key.
 * Which collateral is a Uniswap V2 pair is asked of its chain once; the
 * pairs' reserves and supplies are read again as often as the prices are, and
 * each LP token is priced from them and its pair's tokens' prices.
 */
function useLpTokenPrices(prices: Record<string, number>): LpPrices {
  const tokens = useStore((s) => s.warpCore.tokens);
  const multiProvider = useStore((s) => s.multiProvider);

  const candidateIds = useMemo(
    () => getLpCandidates(tokens).map((t) => `${t.chainName}-${t.collateralAddressOrDenom}`),
    [tokens],
  );

  const { data: pairs } = useQuery({
    // The tokens and the provider are left out of the key: the candidates name them
    // oxlint-disable-next-line @tanstack/query/exhaustive-deps
    queryKey: ['lpPairs', candidateIds],
    queryFn: () => detectLpPairs(tokens, multiProvider),
    enabled: candidateIds.length > 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const pairIds = useMemo(
    () => (pairs ?? []).map((pair) => `${pair.chainName}-${pair.pairAddress}`),
    [pairs],
  );

  const { data: states } = useQuery({
    // oxlint-disable-next-line @tanstack/query/exhaustive-deps
    queryKey: ['lpPairStates', pairIds],
    queryFn: () => fetchLpPairStates(pairs ?? [], multiProvider),
    enabled: pairIds.length > 0,
    staleTime: PRICE_STALE_TIME,
    refetchInterval: PRICE_STALE_TIME,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  return useMemo(
    () => (pairs && states ? computeLpPrices(pairs, states, tokens, prices) : NO_PRICES),
    [pairs, states, tokens, prices],
  );
}

/**
 * Batch-fetch USD prices for all tokens via CoinGecko.
 * Uses deduplicated coinGeckoIds from the store (computed during init).
 * Single query shared across all consumers via TanStack Query deduplication.
 * An LP token is on no price list: its price is computed, in lpPrices, and
 * getTokenUsdPrice reads a token's price from the two.
 */
export function useTokenPrices() {
  const coinGeckoIds = useStore((s) => s.coinGeckoIds);

  const { data, isLoading } = useQuery({
    queryKey: ['tokenPrices', coinGeckoIds],
    queryFn: () => fetchPrices(coinGeckoIds),
    enabled: coinGeckoIds.length > 0,
    staleTime: PRICE_STALE_TIME,
    refetchInterval: PRICE_STALE_TIME,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const prices = data ?? NO_PRICES;
  const lpPrices = useLpTokenPrices(prices);

  return { prices, lpPrices, isLoading };
}
