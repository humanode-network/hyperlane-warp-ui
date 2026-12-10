import { connectorsForWallets } from '@rainbow-me/rainbowkit';
import { describe, expect, test, vi } from 'vitest';

import { evmWalletGroups } from './EvmWalletContext';

vi.mock('@rainbow-me/rainbowkit/styles.css', () => ({}));

const connectors = (projectId: string) =>
  connectorsForWallets(evmWalletGroups(projectId), { appName: 'test', projectId });

describe('evmWalletGroups', () => {
  test('with no WalletConnect project ID, the wallets set up without one', () => {
    expect(() => connectors('')).not.toThrow();
    expect(connectors('')).toHaveLength(1);
  });

  test('with a WalletConnect project ID, every wallet is offered', () => {
    expect(connectors('0123456789abcdef0123456789abcdef').length).toBeGreaterThan(1);
  });

  test('the wallets of the full list do need the ID: without one they throw', () => {
    const full = evmWalletGroups('0123456789abcdef0123456789abcdef');
    expect(() => connectorsForWallets(full, { appName: 'test', projectId: '' })).toThrow(
      'No projectId found',
    );
  });
});
