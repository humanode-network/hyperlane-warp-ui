// spec: specs/plan.md
// seed: tests/page-load/transfer-form-visible.spec.ts

import { test, expect } from '@playwright/test';
import { config } from '../../src/consts/config';
import { getOriginTokenButton, getDestinationTokenButton } from '../helpers/locators';

test.describe('Page Load - Query Param Token Override', () => {
  test('should use query params to set origin and destination tokens', async ({ page }) => {
    // 1. Navigate to app with query params to override origin and destination tokens to HMND,
    // shown as eHMND on Humanode
    await page.goto(
      'http://localhost:3000?origin=humanode&originToken=eHMND&destination=base&destinationToken=HMND',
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
      'http://localhost:3000?origin=nonexistent&originToken=FAKE&destination=nonexistent&destinationToken=FAKE',
    );
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // Should fall back to config defaults
    const originButton = getOriginTokenButton(page);
    await expect(originButton).toBeVisible();
    if (config.defaultOriginToken) {
      const [originChain, originSymbol] = config.defaultOriginToken.split('-');
      await expect(originButton).toHaveAttribute('data-chain', originChain);
      await expect(originButton).toContainText(originSymbol);
    }

    const destButton = getDestinationTokenButton(page);
    await expect(destButton).toBeVisible();
    if (config.defaultDestinationToken) {
      const [destChain, destSymbol] = config.defaultDestinationToken.split('-');
      await expect(destButton).toHaveAttribute('data-chain', destChain);
      await expect(destButton).toContainText(destSymbol);
    }
  });

  test('should handle partial query params (origin only)', async ({ page }) => {
    // 1. Navigate with partial query params (origin only)
    await page.goto('http://localhost:3000?origin=humanode&originToken=eHMND');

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
