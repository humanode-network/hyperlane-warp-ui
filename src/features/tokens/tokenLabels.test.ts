import { describe, expect, test } from 'vitest';

import { tokenDisplayName, tokenDisplaySymbol, tokenOwnSymbolIfLabelled } from './tokenLabels';

// The LP token on Base, the Uniswap V2 pair itself, labelled in the registry.
const labelled = {
  symbol: 'UNI-V2',
  name: 'Uniswap V2',
  displaySymbol: 'HMND-USDC-LP',
  displayName: 'HMND-USDC LP',
};
const plain = { symbol: 'USDC', name: 'USD Coin' };

describe('token labels', () => {
  test('a labelled token is shown by its labels', () => {
    expect(tokenDisplaySymbol(labelled)).toBe('HMND-USDC-LP');
    expect(tokenDisplayName(labelled)).toBe('HMND-USDC LP');
  });

  test('a token without labels is shown by its own symbol and name', () => {
    expect(tokenDisplaySymbol(plain)).toBe('USDC');
    expect(tokenDisplayName(plain)).toBe('USD Coin');
  });

  test('no token is shown as nothing', () => {
    expect(tokenDisplaySymbol(undefined)).toBe('');
    expect(tokenDisplayName(null)).toBe('');
  });

  test("the token's own symbol is given only when it is shown by another", () => {
    expect(tokenOwnSymbolIfLabelled(labelled)).toBe('UNI-V2');
    expect(tokenOwnSymbolIfLabelled(plain)).toBeUndefined();
    expect(tokenOwnSymbolIfLabelled({ ...plain, displaySymbol: 'USDC' })).toBeUndefined();
    expect(tokenOwnSymbolIfLabelled({ ...plain, displayName: 'Label' })).toBeUndefined();
  });
});
