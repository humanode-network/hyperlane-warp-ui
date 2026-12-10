import { expect, test } from '@playwright/test';
import { CHAIN_URL_MAP } from '../helpers/chains';
import { MOCK_EVM_ADDRESS } from '../helpers/constants';
import { installEvmRpcMock } from '../helpers/evmRpc';
import { selectOriginToken } from '../helpers/formFlow';
import { openE2EApp } from '../helpers/page-setup';

test.describe('EVM balance display', () => {
  test('renders mocked ERC20 balance in transfer form', async ({ page }) => {
    await installEvmRpcMock(page, {
      chainUrlMap: CHAIN_URL_MAP,
      erc20: {
        // A wildcard: whichever contract the origin token's balance is read
        // from, the route's or the collateral's, answers with this balance.
        '*': {
          decimals: 6,
          // 1234.567890 USDC = 1_234_567_890 raw (6 decimals) → 0x499602d2
          balances: {
            [MOCK_EVM_ADDRESS.toLowerCase()]: '0x499602d2',
          },
        },
      },
    });

    await openE2EApp(page);
    await selectOriginToken(page, /humanode USDC Humanode/);

    // The .transfer-balance element should eventually show the mocked balance.
    const balance = page.locator('.transfer-balance').first();
    await expect(balance).toBeVisible({ timeout: 20_000 });
    // Every digit of the balance, not a rounded one
    await expect(balance).toContainText('1234.56789 USDC', { timeout: 20_000 });
  });
});
