import { test, expect } from '@playwright/test';
import { getDestinationTokenButton, getOriginTokenButton } from '../helpers/locators';

test.describe('Token Selection - Select Origin Token', () => {
  test('should select a different origin token', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // Open origin token selector
    await getOriginTokenButton(page).click();
    await expect(page.getByText('Select Token')).toBeVisible();

    // Click on the HMND token on Humanode, shown as eHMND
    await page.getByRole('button', { name: /humanode eHMND Humanode/ }).first().click();

    // Modal should close
    await expect(page.getByText('Select Token')).not.toBeVisible();

    // Origin token should now show eHMND on Humanode
    const originButton = getOriginTokenButton(page);
    await expect(originButton).toHaveAttribute('data-chain', 'humanode');
    await expect(originButton).toHaveText(/eHMNDHumanode$/);

    // The default destination has no route from it: the destination follows
    // to the token the new origin does have a route to, HMND on Base.
    const destButton = getDestinationTokenButton(page);
    await expect(destButton).toHaveAttribute('data-chain', 'base');
    await expect(destButton).toHaveText(/HMNDBase$/);
  });
});
