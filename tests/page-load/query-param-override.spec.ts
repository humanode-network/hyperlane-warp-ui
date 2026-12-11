// spec: specs/plan.md
// seed: tests/page-load/transfer-form-visible.spec.ts

import { test, expect } from '@playwright/test';
import { config } from '../../src/consts/config';
import { getOriginTokenButton, getDestinationTokenButton } from '../helpers/locators';
import { tokenNamedBySetting } from '../helpers/tokenSettings';

// A token in the URL is its chain's parameter and its own address: the HMND route's router, from
// the registry's mainnet record, the same address on Humanode and on Base.
const HMND_ROUTER = '0x51C0Acb0D34DC755a90292625d5Fc83FEAf05516';

test.describe('Page Load - Query Param Token Override', () => {
  test('should use query params to set origin and destination tokens', async ({ page }) => {
    // 1. Navigate to app with query params to override origin and destination tokens to HMND,
    // shown as eHMND on Humanode
    await page.goto(
      `http://localhost:3000?origin=humanode&originRouter=${HMND_ROUTER}&destination=base&destinationRouter=${HMND_ROUTER}`,
    );

    // 2. Wait for 'Send' text visible
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // 3. Verify origin: eHMND on Humanode
    const originButton = getOriginTokenButton(page);
    await expect(originButton).toHaveAttribute('data-chain', 'humanode');
    await expect(originButton).toContainText('eHMND');

    // 4. Verify destination: HMND on Base
    const destButton = getDestinationTokenButton(page);
    await expect(destButton).toHaveAttribute('data-chain', 'base');
    await expect(destButton).toContainText('HMND');

    // 5. Verify page.url() includes 'origin=humanode'
    await expect(page).toHaveURL(/origin=humanode/);
  });

  test('should fall back to config defaults with invalid query params', async ({ page }) => {
    await page.goto(
      'http://localhost:3000?origin=nonexistent&originRouter=FAKE&destination=nonexistent&destinationRouter=FAKE',
    );
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // Should fall back to config defaults
    const originButton = getOriginTokenButton(page);
    await expect(originButton).toBeVisible();
    if (config.defaultOriginRouter) {
      const originToken = tokenNamedBySetting(config.defaultOriginRouter);
      await expect(originButton).toHaveAttribute('data-chain', originToken.chainName);
      await expect(originButton).toContainText(originToken.shownSymbol);
    }

    const destButton = getDestinationTokenButton(page);
    await expect(destButton).toBeVisible();
    if (config.defaultDestinationRouter) {
      const destToken = tokenNamedBySetting(config.defaultDestinationRouter);
      await expect(destButton).toHaveAttribute('data-chain', destToken.chainName);
      await expect(destButton).toContainText(destToken.shownSymbol);
    }
  });

  test('should not take a token by its symbol', async ({ page }) => {
    // A symbol names no token for certain, so a link carrying one falls back to the defaults
    await page.goto(
      'http://localhost:3000?origin=humanode&originRouter=eHMND&destination=base&destinationRouter=HMND',
    );
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    const originButton = getOriginTokenButton(page);
    await expect(originButton).toBeVisible();
    if (config.defaultOriginRouter) {
      const originToken = tokenNamedBySetting(config.defaultOriginRouter);
      await expect(originButton).toHaveAttribute('data-chain', originToken.chainName);
      await expect(originButton).toContainText(originToken.shownSymbol);
    }
  });

  test('should handle partial query params (origin only)', async ({ page }) => {
    // 1. Navigate with partial query params (origin only)
    await page.goto(`http://localhost:3000?origin=humanode&originRouter=${HMND_ROUTER}`);

    // 2. Wait for 'Send' text visible
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // 3. Verify origin: eHMND on Humanode
    const originButton = getOriginTokenButton(page);
    await expect(originButton).toHaveAttribute('data-chain', 'humanode');
    await expect(originButton).toContainText('eHMND');

    // 4. Verify destination is visible: page.getByTestId('token-select-destination')
    await expect(page.getByTestId('token-select-destination')).toBeVisible();
  });
});
