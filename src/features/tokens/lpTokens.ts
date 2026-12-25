import { IToken, MultiProtocolProvider } from '@humanode-hyperlane/sdk';
import { ProtocolType, eqAddress } from '@humanode-hyperlane/utils';
import {
  BaseError,
  ContractFunctionRevertedError,
  ContractFunctionZeroDataError,
  type Hex,
  type PublicClient,
  formatUnits,
  isAddress,
  parseAbi,
} from 'viem';

import { getTokenKey } from './utils';

// The part of a Uniswap V2 pair that tells it from any other ERC-20 and that
// its price is computed from. Forks of Uniswap V2 keep these four functions.
const uniswapV2PairAbi = parseAbi([
  'function token0() view returns (address)',
  'function token1() view returns (address)',
  'function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function totalSupply() view returns (uint256)',
]);

type ReadClient = Pick<PublicClient, 'readContract'>;

/** A warp route whose collateral is a Uniswap V2 pair's LP token. */
export interface LpPair {
  chainName: string;
  /** The pair, which is the LP token itself. */
  pairAddress: Hex;
  token0: Hex;
  token1: Hex;
  /** The LP token's decimals, as the route records them. */
  decimals: number;
  /** The keys of the route's tokens: the collateral and the tokens connected to it. */
  tokenKeys: string[];
}

export interface LpPairState {
  reserve0: bigint;
  reserve1: bigint;
  totalSupply: bigint;
}

/** One side of a pair, as far as its USD price is known. */
export interface LpPairSide {
  decimals: number;
  price: number;
}

/** USD prices of LP tokens, by token key (getTokenKey). */
export type LpPrices = Record<string, number>;

/**
 * The tokens that may be LP tokens: an EVM route's collateral with no
 * CoinGecko ID, one per collateral. A route's tokens share a CoinGecko ID
 * once any of them has one, so a priced route is never asked about.
 */
export function getLpCandidates(tokens: IToken[]): IToken[] {
  const seen = new Set<string>();
  return tokens.filter((token) => {
    if (token.protocol !== ProtocolType.Ethereum) return false;
    if (token.coinGeckoId || !token.collateralAddressOrDenom) return false;
    if (!isAddress(token.collateralAddressOrDenom)) return false;
    const id = `${token.chainName}-${token.collateralAddressOrDenom.toLowerCase()}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

// A contract that has no such function either reverts or returns nothing.
// Any other failure is the RPC's, and says nothing about the contract.
function isNoSuchFunction(error: unknown): boolean {
  if (!(error instanceof BaseError)) return false;
  return !!error.walk(
    (e) => e instanceof ContractFunctionRevertedError || e instanceof ContractFunctionZeroDataError,
  );
}

/**
 * Whether the contract at the address is a Uniswap V2 pair: it answers
 * token0, token1, getReserves and totalSupply. Returns the pair's two tokens,
 * or null when the contract lacks any of the four. Throws when the RPC fails,
 * so that a failed read is not taken for "not a pair".
 */
export async function readUniswapV2Pair(
  client: ReadClient,
  address: Hex,
): Promise<{ token0: Hex; token1: Hex } | null> {
  try {
    const contract = { address, abi: uniswapV2PairAbi } as const;
    const [token0, token1] = await Promise.all([
      client.readContract({ ...contract, functionName: 'token0' }),
      client.readContract({ ...contract, functionName: 'token1' }),
      client.readContract({ ...contract, functionName: 'getReserves' }),
      client.readContract({ ...contract, functionName: 'totalSupply' }),
    ]);
    if (eqAddress(token0, token1)) return null;
    return { token0, token1 };
  } catch (error) {
    if (isNoSuchFunction(error)) return null;
    throw error;
  }
}

export async function readLpPairState(client: ReadClient, address: Hex): Promise<LpPairState> {
  const contract = { address, abi: uniswapV2PairAbi } as const;
  const [[reserve0, reserve1], totalSupply] = await Promise.all([
    client.readContract({ ...contract, functionName: 'getReserves' }),
    client.readContract({ ...contract, functionName: 'totalSupply' }),
  ]);
  return { reserve0, reserve1, totalSupply };
}

/** Asks the chain which of the candidates are Uniswap V2 pairs. */
export async function detectLpPairs(
  tokens: IToken[],
  multiProvider: MultiProtocolProvider,
): Promise<LpPair[]> {
  const pairs = await Promise.all(
    getLpCandidates(tokens).map(async (token): Promise<LpPair | null> => {
      const pairAddress = token.collateralAddressOrDenom as Hex;
      const pair = await readUniswapV2Pair(
        multiProvider.getViemProvider(token.chainName),
        pairAddress,
      );
      if (!pair) return null;
      const connected = token.connections?.map((connection) => connection.token as IToken) ?? [];
      return {
        chainName: token.chainName,
        pairAddress,
        ...pair,
        decimals: token.decimals,
        tokenKeys: [token, ...connected].map(getTokenKey),
      };
    }),
  );
  return pairs.filter((pair): pair is LpPair => !!pair);
}

/** The pairs' reserves and supplies, in the pairs' order. */
export function fetchLpPairStates(
  pairs: LpPair[],
  multiProvider: MultiProtocolProvider,
): Promise<LpPairState[]> {
  return Promise.all(
    pairs.map((pair) =>
      readLpPairState(multiProvider.getViemProvider(pair.chainName), pair.pairAddress),
    ),
  );
}

/**
 * What the app knows of an ERC-20 on a chain: the decimals and USD price of a
 * route's token that is that ERC-20, either a route's collateral or a
 * synthetic, which is its own router. A native token is no ERC-20.
 */
export function findPricedToken(
  tokens: IToken[],
  chainName: string,
  address: string,
  prices: Record<string, number>,
): LpPairSide | undefined {
  for (const token of tokens) {
    if (token.chainName !== chainName || token.protocol !== ProtocolType.Ethereum) continue;
    if (token.isHypNative() || !token.coinGeckoId) continue;
    const erc20Address = token.collateralAddressOrDenom || token.addressOrDenom;
    if (!eqAddress(erc20Address, address)) continue;
    const price = prices[token.coinGeckoId];
    if (price == null) continue;
    return { decimals: token.decimals, price };
  }
  return undefined;
}

/**
 * The USD price of one whole LP token: the pool's value over the LP token's
 * supply. The pool's value is its two reserves at their prices. A constant
 * product pool holds the same value on each side at its own price, so with
 * one side's price alone the pool's value is twice that side's. With neither
 * price, or no supply, there is no price.
 */
export function computeLpTokenPrice(
  state: LpPairState,
  lpDecimals: number,
  side0: LpPairSide | undefined,
  side1: LpPairSide | undefined,
): number | undefined {
  const supply = Number(formatUnits(state.totalSupply, lpDecimals));
  if (!(supply > 0)) return undefined;

  const value0 = side0 && Number(formatUnits(state.reserve0, side0.decimals)) * side0.price;
  const value1 = side1 && Number(formatUnits(state.reserve1, side1.decimals)) * side1.price;

  let poolValue: number;
  if (value0 !== undefined && value1 !== undefined) poolValue = value0 + value1;
  else if (value0 !== undefined) poolValue = value0 * 2;
  else if (value1 !== undefined) poolValue = value1 * 2;
  else return undefined;

  const price = poolValue / supply;
  return Number.isFinite(price) && price > 0 ? price : undefined;
}

/** The LP tokens' prices by token key, for every token of each pair's route. */
export function computeLpPrices(
  pairs: LpPair[],
  states: LpPairState[],
  tokens: IToken[],
  prices: Record<string, number>,
): LpPrices {
  const result: LpPrices = {};
  pairs.forEach((pair, index) => {
    const state = states[index];
    if (!state) return;
    const price = computeLpTokenPrice(
      state,
      pair.decimals,
      findPricedToken(tokens, pair.chainName, pair.token0, prices),
      findPricedToken(tokens, pair.chainName, pair.token1, prices),
    );
    if (price === undefined) return;
    for (const key of pair.tokenKeys) result[key] = price;
  });
  return result;
}

/**
 * A token's USD price: CoinGecko's when the token has an ID there and a price
 * came back, else the one computed for it as an LP token.
 */
export function getTokenUsdPrice(
  token: IToken | undefined,
  prices: Record<string, number>,
  lpPrices: LpPrices,
): number | undefined {
  if (!token) return undefined;
  const price = token.coinGeckoId ? prices[token.coinGeckoId] : undefined;
  return price ?? lpPrices[getTokenKey(token)];
}
