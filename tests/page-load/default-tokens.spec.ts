import { test, expect } from '@playwright/test';
import { config } from '../../src/consts/config';
import { getOriginTokenButton, getDestinationTokenButton } from '../helpers/locators';
import { tokenNamedBySetting } from '../helpers/tokenSettings';

test.describe('Page Load - Default Tokens', () => {
  test('should show config default origin and destination tokens if defined', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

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
});
