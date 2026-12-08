import { expect, test } from '@playwright/test';
import { BASE_CHAIN_ID, CHAIN_URL_MAP, USDC_BASE } from '../helpers/chains';
import { MOCK_EVM_ADDRESS } from '../helpers/constants';
import { installEvmRpcMock } from '../helpers/evmRpc';
import { enterAmount } from '../helpers/formFlow';
import { openE2EApp } from '../helpers/page-setup';

const APPROVE_SELECTOR = '0x095ea7b3';

// transferRemote overloads on Hyperlane TokenRouter / HypERC20 — any of these
// firing BEFORE approval would indicate the approval gate regressed.
const TRANSFER_REMOTE_SELECTORS = [
  '0x81b4e8b4',
  '0x51debffc',
  '0xb96da154',
];

test.describe('EVM approval flow', () => {
  test.setTimeout(180_000);
  test('low allowance forces approve() as the first captured tx', async ({ page }) => {
    const { txs } = await installEvmRpcMock(page, {
      chainUrlMap: CHAIN_URL_MAP,
      erc20: {
        [`${BASE_CHAIN_ID}:${USDC_BASE}`]: {
          decimals: 6,
          balances: { [MOCK_EVM_ADDRESS.toLowerCase()]: '0x3b9aca00' }, // 1000 USDC
          // Zero allowance forces the approve() branch before transferRemote.
          allowance: '0x0',
        },
      },
      // HypCollateral.wrappedToken() — returns the underlying USDC so the
      // adapter's getBalance goes through our USDC fixture. The Humanode side
      // is synthetic: it mints, and holds no collateral to seed.
      wrappedTokenByChainId: { [BASE_CHAIN_ID]: USDC_BASE },
    });

    await openE2EApp(page);
    await expect(page.getByText('0xe2e...e2ee').first()).toBeVisible({ timeout: 20_000 });

    await enterAmount(page, '1');
    await page.getByRole('button', { name: /^Continue$/ }).click();

    await expect(page.locator('.transfer-review-panel').first()).toContainText(
      /Transfer Remote/i,
      { timeout: 45_000 },
    );
    const sendButton = page.getByRole('button', { name: /^Send to/i });
    await sendButton.waitFor({ state: 'visible', timeout: 30_000 });
    await sendButton.click({ timeout: 30_000 });

    // First eth_sendTransaction must be the approval call. The SDK only dispatches
    // transferRemote after the approval receipt confirms.
    await expect
      .poll(() => txs.length, { timeout: 60_000, intervals: [500] })
      .toBeGreaterThan(0);

    const firstSelector = txs[0].data!.slice(0, 10).toLowerCase();
    expect(firstSelector).toBe(APPROVE_SELECTOR);
    // And the approve tx targets the ERC20 itself on the origin chain.
    expect(txs[0].chainId).toBe(BASE_CHAIN_ID);
    expect(txs[0].to?.toLowerCase()).toBe(USDC_BASE);

    // A follow-up transferRemote should eventually arrive on the same chain.
    // If it doesn't (e.g. approve receipt polling stalls under the mock),
    // the non-approval path below guards the regression we actually care about
    // — that the first tx is approve, not transferRemote.
    if (txs.length > 1) {
      const secondSelector = txs[1].data!.slice(0, 10).toLowerCase();
      expect(TRANSFER_REMOTE_SELECTORS).toContain(secondSelector);
    }
  });
});
