import { expect, test } from '@playwright/test'

test('opens @smoke', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Skirting Board GP')).toBeVisible()
})
