import { test, expect } from '@playwright/test';
import { getTipCard } from '../helpers/locators';

test.describe('Page Load - Tip Card', () => {
  test('should not display tip card', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await page.getByText('Send').first().waitFor({ state: 'visible' });

    // The tip card advertises the template, and is off in the config
    await expect(getTipCard(page)).toHaveCount(0);
  });
});
