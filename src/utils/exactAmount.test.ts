import { toWei } from '@humanode-hyperlane/utils';
import { describe, expect, test } from 'vitest';

import { formatExactAmount } from './exactAmount';

describe('formatExactAmount', () => {
  test('every digit of the amount, none rounded', () => {
    expect(formatExactAmount(361006944444444444568940n, 18)).toBe('361006.94444444444456894');
    expect(formatExactAmount(1234567890n, 6)).toBe('1234.56789');
    expect(formatExactAmount(12050000000000n, 18)).toBe('0.00001205');
  });

  test('the smallest unit, without an exponent', () => {
    expect(formatExactAmount(1n, 18)).toBe('0.000000000000000001');
  });

  test('no trailing zeros, and no point for a whole amount', () => {
    expect(formatExactAmount(5000000n, 6)).toBe('5');
    expect(formatExactAmount(0n, 18)).toBe('0');
    expect(formatExactAmount(7n, 0)).toBe('7');
  });

  test('the amount field turns it back into the same amount', () => {
    for (const [amount, decimals] of [
      [361006944444444444568940n, 18],
      [59203726546032000n, 18],
      [1n, 18],
      [1234567890n, 6],
    ] as const) {
      expect(toWei(formatExactAmount(amount, decimals), decimals)).toBe(amount.toString());
    }
  });
});
