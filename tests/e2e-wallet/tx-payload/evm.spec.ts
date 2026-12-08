import { expect, test } from '@playwright/test';
import { BASE_CHAIN_ID, CHAIN_URL_MAP, USDC_BASE } from '../helpers/chains';
import { MOCK_EVM_ADDRESS } from '../helpers/constants';
import { installEvmRpcMock } from '../helpers/evmRpc';
import { enterAmount } from '../helpers/formFlow';
import { openE2EApp } from '../helpers/page-setup';


// transferRemote overloads on Hyperlane TokenRouter / HypERC20.
const TRANSFER_REMOTE_SELECTORS = [
  '0x81b4e8b4', // transferRemote(uint32,bytes32,uint256)
  '0x51debffc', // transferRemote(uint32,bytes32,uint256,bytes,address)
  '0xb96da154', // transferRemote(uint32,bytes32,uint256,uint256)
];
test.describe('EVM tx payload capture', () => {
  // Full review + send flow needs extra time for fee resolution and tx confirmation.
  test.setTimeout(180_000);
  test('default Base→Humanode USDC Send emits an on-chain tx with correct chain + selector', async ({
    page,
  }) => {
    const { txs } = await installEvmRpcMock(page, {
      chainUrlMap: CHAIN_URL_MAP,
      erc20: {
        [`${BASE_CHAIN_ID}:${USDC_BASE}`]: {
          decimals: 6,
          balances: { [MOCK_EVM_ADDRESS.toLowerCase()]: '0x3b9aca00' }, // 1000 USDC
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

    // Review panel ready.
    await expect(page.locator('.transfer-review-panel').first()).toContainText(
      /Transfer Remote/i,
      { timeout: 45_000 },
    );

    const sendButton = page.getByRole('button', { name: /^Send to/i });
    await sendButton.waitFor({ state: 'visible', timeout: 30_000 });
    await sendButton.click({ timeout: 30_000 });

    // eth_sendTransaction reaches the RPC mock.
    await expect
      .poll(() => txs.length, { timeout: 60_000, intervals: [500] })
      .toBeGreaterThan(0);

    const captured = txs[txs.length - 1];
    expect(captured.chainId).toBe(BASE_CHAIN_ID);
    expect(captured.to).toMatch(/^0x[0-9a-fA-F]{40}$/);
    expect(captured.data).toBeDefined();
    const selector = captured.data!.slice(0, 10).toLowerCase();
    expect(TRANSFER_REMOTE_SELECTORS).toContain(selector);
  });
});
