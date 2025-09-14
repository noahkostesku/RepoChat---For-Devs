import { test, expect } from '@playwright/test';

test.describe('Repo Chat Extension', () => {
  test('should load extension popup', async ({ page }) => {
    await page.goto('/dist/src/popup/popup.html');
    await expect(page.locator('h1')).toContainText('Repo Chat');
  });

  test('should show error when not on GitHub', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).chrome = {
        tabs: {
          query: () => Promise.resolve([{ url: 'https://google.com' }])
        }
      };
    });

    await page.goto('/dist/src/popup/popup.html');
    
    await expect(page.locator('text=Please navigate to a GitHub profile page')).toBeVisible();
  });

  test('should render style and length controls', async ({ page }) => {
    await page.goto('/dist/src/popup/popup.html');
    await expect(page.locator('text=Style')).toBeVisible();
    await expect(page.locator('select')).toHaveCount(2);
    await expect(page.locator('text=Length')).toBeVisible();
  });

  test('should have correct dropdown options', async ({ page }) => {
    await page.goto('/dist/src/popup/popup.html');

    const styleSelect = page.locator('select').first();
    await expect(styleSelect.locator('option[value="casual"]')).toContainText('Casual');
    await expect(styleSelect.locator('option[value="formal"]')).toContainText('Formal');
    
    const lengthSelect = page.locator('select').nth(1);
    await expect(lengthSelect.locator('option[value="short"]')).toContainText('Short');
    await expect(lengthSelect.locator('option[value="medium"]')).toContainText('Medium');
  });

  test('should show copy all button', async ({ page }) => {
    await page.goto('/dist/src/popup/popup.html');
    
    await expect(page.locator('button:has-text("Copy All Questions")')).toBeVisible();
  });
}); 