import { expect, test } from '@playwright/test';
import {
  BASE_SEPOLIA_CHAIN_ID,
  CHAIN_URL_MAP,
  USDC_ROUTER_HUMANODE_TESTNET5,
} from '../helpers/chains';
import { MOCK_EVM_ADDRESS } from '../helpers/constants';
import { installEvmRpcMock, ROUTER_COLLATERAL_SEED } from '../helpers/evmRpc';
import { enterAmount } from '../helpers/formFlow';
import { openE2EApp } from '../helpers/page-setup';

const USDC_BASE_SEPOLIA = '0x036cbd53842c5426634e7929541ec2318f3dcf7e';

test.describe('EVM same-symbol dedup', () => {
  test('selecting Base Sepolia USDC resolves the testnet route (not the mainnet one)', async ({
    page,
  }) => {
    await installEvmRpcMock(page, {
      chainUrlMap: CHAIN_URL_MAP,
      erc20: {
        '*': { decimals: 6, defaultBalance: ROUTER_COLLATERAL_SEED },
        [`${BASE_SEPOLIA_CHAIN_ID}:${USDC_BASE_SEPOLIA}`]: {
          decimals: 6,
          // Fixture lookup is first-match-wins, not a field merge (see
          // handleEthCall: erc20[key] ?? erc20[to] ?? erc20['*']) — once this
          // specific key resolves the '*' wildcard is ignored, so the seed
          // must be repeated here for owners other than MOCK_EVM_ADDRESS.
          defaultBalance: ROUTER_COLLATERAL_SEED,
          balances: { [MOCK_EVM_ADDRESS.toLowerCase()]: '0x3b9aca00' }, // 1000 USDC
        },
      },
      wrappedTokenByChainId: { [BASE_SEPOLIA_CHAIN_ID]: USDC_BASE_SEPOLIA },
    });

    await openE2EApp(page);
    await expect(page.getByText('0xe2e...e2ee').first()).toBeVisible({ timeout: 15_000 });

    // The default origin is USDC on Base: the same symbol on another chain.
    // The picker lists the featured tokens and those with a route to the
    // other side; a search lists the rest, the testnets' among them.
    await page.getByTestId('token-select-origin').dispatchEvent('click');
    await page.getByText('Select Token').waitFor({ state: 'visible', timeout: 30_000 });
    await page.getByLabel('Search tokens').fill('USDC');
    await page
      .getByRole('button', { name: /basesepolia USDC Base Sepolia/ })
      .first()
      .dispatchEvent('click', undefined, { timeout: 30_000 });
    await page.getByText('Select Token').waitFor({ state: 'hidden', timeout: 30_000 });
    // The origin token field shows the chain — must be Base Sepolia, and the
    // destination must have followed it to the testnet route's other side.
    await expect(page.getByTestId('token-select-origin')).toHaveAttribute(
      'data-chain',
      'basesepolia',
    );
    await expect(page.getByTestId('token-select-destination')).toHaveAttribute(
      'data-chain',
      'humanodetestnet5',
    );

    await enterAmount(page, '1');
    await page.getByRole('button', { name: /^Continue$/ }).click();

    // Gate on the Send button — only renders when isReview=true (validate
    // passed). The .transfer-review-panel element stays in DOM with max-h-0
    // even when isReview=false, so checking its text directly would silently
    // succeed on a validate failure and miss the regression below.
    await expect(page.getByRole('button', { name: /Send to /i })).toBeVisible({
      timeout: 30_000,
    });

    // Then wait for fee quotes to settle — the panel renders a spinner while
    // isLoading=true, and the Remote Token row only mounts afterwards. Without
    // this, the address assertion below relies on Playwright's default 5s
    // timeout which is tight on slow CI runners.
    const reviewPanel = page.locator('.transfer-review-panel').first();
    await expect(reviewPanel).toContainText(/Remote Token/i, { timeout: 30_000 });

    // Review panel populating with the Transfer Remote section proves the
    // route resolved against the Base Sepolia USDC (a failed dedup would
    // surface a validation error or the mainnet route's remote token here).
    await expect(reviewPanel).toContainText(/Transfer Remote/i);
    await expect(reviewPanel).toContainText(/1 USDC/);
    // Remote token must be the testnet route's contract on Humanode Testnet 5.
    await expect(reviewPanel).toContainText(new RegExp(USDC_ROUTER_HUMANODE_TESTNET5, 'i'));
  });
});
