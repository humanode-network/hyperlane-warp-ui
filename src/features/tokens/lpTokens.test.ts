import { IToken, TokenStandard } from '@humanode-hyperlane/sdk';
import { ProtocolType } from '@humanode-hyperlane/utils';
import {
  BaseError,
  ContractFunctionExecutionError,
  ContractFunctionZeroDataError,
  type Hex,
  parseAbi,
} from 'viem';
import { describe, expect, test, vi } from 'vitest';

import { createMockToken, createTokenConnectionMock } from '../../utils/test';
import {
  LpPair,
  computeLpPrices,
  computeLpTokenPrice,
  findPricedToken,
  getLpCandidates,
  getTokenUsdPrice,
  readUniswapV2Pair,
} from './lpTokens';
import { getTokenKey } from './utils';

const PAIR = '0xC893723cC140e26B9613Fd3A2f94b9B73f46fb90' as Hex;
const HMND = '0x51C0Acb0D34DC755a90292625d5Fc83FEAf05516' as Hex;
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' as Hex;
const LP_ROUTER = '0x684B21ccBB681062Dd1Bf07B660b1CA882C84Ac2';
const USDC_ROUTER = '0x5C8bc53997995fCAc85586Fc5516db8Ebc5F0261';

function evmToken(args: Parameters<typeof createMockToken>[0]) {
  const token = createMockToken(args);
  vi.spyOn(token, 'protocol', 'get').mockReturnValue(ProtocolType.Ethereum);
  return token;
}

const lpOnHumanode = { chainName: 'humanode', symbol: 'HMND-USDC-LP', addressOrDenom: LP_ROUTER };
const lpToken = evmToken({
  chainName: 'base',
  symbol: 'UNI-V2',
  decimals: 18,
  addressOrDenom: LP_ROUTER,
  collateralAddressOrDenom: PAIR,
  connections: [
    createTokenConnectionMock(undefined, {
      ...lpOnHumanode,
      decimals: 18,
      standard: TokenStandard.EvmHypSynthetic,
      collateralAddressOrDenom: undefined,
    }),
  ],
});
const hmndToken = evmToken({
  chainName: 'base',
  symbol: 'HMND',
  decimals: 18,
  standard: TokenStandard.EvmHypSynthetic,
  addressOrDenom: HMND,
  collateralAddressOrDenom: undefined,
  coinGeckoId: 'humanode',
});
const usdcToken = evmToken({
  chainName: 'base',
  symbol: 'USDC',
  decimals: 6,
  addressOrDenom: USDC_ROUTER,
  collateralAddressOrDenom: USDC,
  coinGeckoId: 'usd-coin',
});
const tokens = [lpToken, hmndToken, usdcToken];
const prices = { humanode: 0.002, 'usd-coin': 1 };

// 1,000,000 HMND and 2,000 USDC behind 40 LP tokens
const state = {
  reserve0: 1_000_000n * 10n ** 18n,
  reserve1: 2_000n * 10n ** 6n,
  totalSupply: 40n * 10n ** 18n,
};
const hmndSide = { decimals: 18, price: 0.002 };
const usdcSide = { decimals: 6, price: 1 };

describe('getLpCandidates', () => {
  test('takes the collateral with no CoinGecko ID, once', () => {
    expect(getLpCandidates([...tokens, lpToken])).toEqual([lpToken]);
  });

  test('leaves out tokens of other protocols', () => {
    const cosmosToken = createMockToken({ collateralAddressOrDenom: PAIR });
    vi.spyOn(cosmosToken, 'protocol', 'get').mockReturnValue(ProtocolType.Cosmos);
    expect(getLpCandidates([cosmosToken])).toEqual([]);
  });
});

describe('readUniswapV2Pair', () => {
  const abi = parseAbi(['function token0() view returns (address)']);

  function clientAnswering(answers: Record<string, unknown>) {
    return {
      readContract: vi.fn(({ functionName }: { functionName: string }) => {
        const answer = answers[functionName];
        return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
      }),
    } as unknown as Parameters<typeof readUniswapV2Pair>[0];
  }

  const pairAnswers = {
    token0: HMND,
    token1: USDC,
    getReserves: [state.reserve0, state.reserve1, 0],
    totalSupply: state.totalSupply,
  };

  test('returns the two tokens of a pair', async () => {
    expect(await readUniswapV2Pair(clientAnswering(pairAnswers), PAIR)).toEqual({
      token0: HMND,
      token1: USDC,
    });
  });

  test('returns null for a contract with no such function', async () => {
    const noData = new ContractFunctionExecutionError(
      new ContractFunctionZeroDataError({ functionName: 'token0' }),
      { abi, functionName: 'token0' },
    );
    const client = clientAnswering({ ...pairAnswers, token0: noData });
    expect(await readUniswapV2Pair(client, USDC)).toBeNull();
  });

  test('throws when the RPC fails', async () => {
    const client = clientAnswering({
      ...pairAnswers,
      token0: new BaseError('HTTP request failed'),
    });
    await expect(readUniswapV2Pair(client, PAIR)).rejects.toThrow('HTTP request failed');
  });
});

describe('findPricedToken', () => {
  test('finds a collateral by its collateral address', () => {
    expect(findPricedToken(tokens, 'base', USDC.toLowerCase(), prices)).toEqual(usdcSide);
  });

  test('finds a synthetic by its own address', () => {
    expect(findPricedToken(tokens, 'base', HMND, prices)).toEqual(hmndSide);
  });

  test('finds nothing on another chain, for a router, or without a price', () => {
    expect(findPricedToken(tokens, 'humanode', USDC, prices)).toBeUndefined();
    expect(findPricedToken(tokens, 'base', USDC_ROUTER, prices)).toBeUndefined();
    expect(findPricedToken(tokens, 'base', USDC, {})).toBeUndefined();
  });

  test('does not take a native token for an ERC-20', () => {
    const native = evmToken({
      chainName: 'base',
      standard: TokenStandard.EvmHypNative,
      addressOrDenom: HMND,
      collateralAddressOrDenom: undefined,
      coinGeckoId: 'humanode',
    });
    expect(findPricedToken([native], 'base', HMND, prices)).toBeUndefined();
  });
});

describe('computeLpTokenPrice', () => {
  test('is the two reserves at their prices over the supply', () => {
    // 1,000,000 × 0.002 + 2,000 × 1 = 4,000 USD over 40 LP tokens
    expect(computeLpTokenPrice(state, 18, hmndSide, usdcSide)).toBeCloseTo(100);
  });

  test('doubles the one side whose price is known', () => {
    expect(computeLpTokenPrice(state, 18, undefined, usdcSide)).toBeCloseTo(100);
    expect(computeLpTokenPrice(state, 18, { decimals: 18, price: 0.003 }, undefined)).toBeCloseTo(
      150,
    );
  });

  test('has no price with neither side priced or no supply', () => {
    expect(computeLpTokenPrice(state, 18, undefined, undefined)).toBeUndefined();
    expect(
      computeLpTokenPrice({ ...state, totalSupply: 0n }, 18, hmndSide, usdcSide),
    ).toBeUndefined();
  });
});

describe('computeLpPrices and getTokenUsdPrice', () => {
  const lpOnHumanodeToken = lpToken.connections![0].token as IToken;
  const pair: LpPair = {
    chainName: 'base',
    pairAddress: PAIR,
    token0: HMND,
    token1: USDC,
    decimals: 18,
    tokenKeys: [getTokenKey(lpToken), getTokenKey(lpOnHumanodeToken)],
  };
  const lpPrices = computeLpPrices([pair], [state], tokens, prices);

  test('prices every token of the route', () => {
    expect(getTokenUsdPrice(lpToken, prices, lpPrices)).toBeCloseTo(100);
    expect(getTokenUsdPrice(lpOnHumanodeToken, prices, lpPrices)).toBeCloseTo(100);
  });

  test('keeps CoinGecko prices for listed tokens', () => {
    expect(getTokenUsdPrice(usdcToken, prices, lpPrices)).toBe(1);
    expect(getTokenUsdPrice(undefined, prices, lpPrices)).toBeUndefined();
  });

  test('leaves a pair without a state unpriced', () => {
    expect(computeLpPrices([pair], [], tokens, prices)).toEqual({});
  });
});
