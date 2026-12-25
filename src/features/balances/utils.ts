import { Token } from '@humanode-hyperlane/sdk';

import { formatExactAmount } from '../../utils/exactAmount';
import { LpPrices, getTokenUsdPrice } from '../tokens/lpTokens';
import { getTokenKey } from '../tokens/utils';

export function formatBalance(balance: bigint, decimals: number): string {
  return formatExactAmount(balance, decimals);
}

export function formatUsd(value: number, approximate = false): string {
  if (value < 0.01) return '<$0.01';
  const prefix = approximate ? '≈$' : '$';
  return `${prefix}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function getUsdValue(
  token: Token,
  balances: Record<string, bigint>,
  prices: Record<string, number>,
  lpPrices: LpPrices = {},
): number | null {
  const key = getTokenKey(token);
  const bal = balances[key];
  if (bal == null) return null;
  const price = getTokenUsdPrice(token, prices, lpPrices);
  if (price == null) return null;
  return (Number(bal) / 10 ** token.decimals) * price;
}
