import { test, expect } from '@playwright/test';
import { getOriginTokenButton } from '../helpers/locators';

const chainRows = '.token-picker-chain-row[data-chain]';

test.describe('Chain Selection - Filter by Protocol', () => {
  test('should filter chains by a protocol none of the chains is of', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // Open token selector
    await getOriginTokenButton(page).click();
    await expect(page.getByText('Select Token')).toBeVisible();

    // Baseline: the registry's chains are listed
    await expect(page.locator(`${chainRows}[data-chain="humanode"]`)).toBeVisible();

    // Open filter dropdown
    await page.getByRole('button', { name: 'Filter chains' }).click();

    // Click Sealevel protocol filter
    await page.getByRole('button', { name: 'Sealevel' }).click();

    // Clear button appears only when a filter is active — confirms click took effect
    await expect(page.getByText('Clear')).toBeVisible();

    // Every chain of the registry is an EVM one: none remains
    await expect(page.locator(chainRows)).toHaveCount(0);
  });

  test('should clear filters', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    await getOriginTokenButton(page).click();
    await page.getByRole('button', { name: 'Filter chains' }).click();

    // Apply a filter
    await page.getByRole('button', { name: 'Testnet', exact: true }).click();

    // Clear button should appear
    await expect(page.getByText('Clear')).toBeVisible();
    await expect(page.locator(`${chainRows}[data-chain="humanode"]`)).toHaveCount(0);

    // Click Clear
    await page.getByText('Clear').click();

    // All chains should be visible again (including mainnet)
    await expect(page.getByRole('button', { name: 'humanode Humanode', exact: true })).toBeVisible();
  });
});
