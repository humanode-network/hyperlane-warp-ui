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

    // Should show HMND tokens in the list, and none of the others
    await expect(page.locator('.token-picker-symbol', { hasText: 'HMND' }).first()).toBeVisible();
    await expect(page.locator('.token-picker-symbol', { hasText: 'UNI-V2' })).toHaveCount(0);
  });
});
