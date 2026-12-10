import { formatUnits } from 'viem';

/**
 * An amount of a token's smallest units as a decimal number of whole tokens, exactly: every
 * digit the amount has, none rounded and none added. Whatever is shown or put into the amount
 * field is this, so that it is what the chain holds: a balance rounded up shows more than can
 * be sent, and one rounded down leaves dust behind.
 */
export function formatExactAmount(amount: bigint, decimals: number): string {
  return formatUnits(amount, decimals);
}
