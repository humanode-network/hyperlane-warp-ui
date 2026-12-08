import { test, expect } from '@playwright/test';
import { getOriginTokenButton } from '../helpers/locators';

test.describe('Chain Selection - Sort Chains', () => {
  test('should open sort dropdown and show sort options', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    await getOriginTokenButton(page).click();
    await expect(page.getByText('Select Token')).toBeVisible();

    // Open sort dropdown
    await page.getByRole('button', { name: 'Sort: Featured (asc)' }).click();

    // Should show sort options
    await expect(page.getByText('Sort by')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Featured', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Name', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chain Id', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Protocol', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Toggle sort order' })).toBeVisible();
  });

  test('should sort chains by Chain Id', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    await getOriginTokenButton(page).click();

    const chainRows = page.locator('.token-picker-chain-row[data-chain]');
    await expect(chainRows.first()).toBeVisible();

    // Switch to Chain Id sort
    await page.getByRole('button', { name: 'Sort: Featured (asc)' }).click();
    await page.getByRole('button', { name: 'Chain Id', exact: true }).click();

    // The chains are in the order of their chain ids
    await expect(chainRows).toHaveCount(4);
    await expect(chainRows.nth(0)).toHaveAttribute('data-chain', 'humanode');
    await expect(chainRows.nth(1)).toHaveAttribute('data-chain', 'base');
    await expect(chainRows.nth(2)).toHaveAttribute('data-chain', 'humanodetestnet5');
    await expect(chainRows.nth(3)).toHaveAttribute('data-chain', 'basesepolia');
  });

  test('should toggle sort order', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    await getOriginTokenButton(page).click();

    const chainRows = page.locator('.token-picker-chain-row[data-chain]');

    // Switch from default Featured sort to Name asc.
    await page.getByRole('button', { name: 'Sort: Featured (asc)' }).click();
    await page.getByRole('button', { name: 'Name', exact: true }).click();

    // Name asc: Base is the first chain.
    await expect(chainRows.first()).toHaveAttribute('data-chain', 'base');

    // Open sort and toggle order to desc
    await page.getByRole('button', { name: 'Sort: Name (asc)' }).click();
    await page.getByRole('button', { name: 'Toggle sort order' }).click();

    // Name desc: Humanode Testnet 5 is the first chain.
    await expect(chainRows.first()).toHaveAttribute('data-chain', 'humanodetestnet5');
  });
});
