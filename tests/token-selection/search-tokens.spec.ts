import { test, expect } from '@playwright/test';
import { getOriginTokenButton } from '../helpers/locators';

test.describe('Token Selection - Search Tokens', () => {
  test('should search tokens by name', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // Open origin token selector
    await getOriginTokenButton(page).click();
    await expect(page.getByText('Select Token')).toBeVisible();

    // Type in token search
    await page.getByPlaceholder('Search Name, Symbol, or Contract Address').fill('HMND');

    // Should show the HMND tokens (eHMND, HMND) and the LP token, whose names hold HMND,
    // and not USDC
    await expect(page.locator('.token-picker-symbol', { hasText: /^eHMND$/ }).first()).toBeVisible();
    await expect(page.locator('.token-picker-symbol', { hasText: /^HMND$/ }).first()).toBeVisible();
    await expect(page.locator('.token-picker-symbol', { hasText: /^USDC$/ })).toHaveCount(0);
  });
});
