import { expect, test } from '@playwright/test'
import { seenHowToPlay } from './helpers'

// Skip: for a question you don't know. One tap, and the intern signs nobody for £50m.

test('one tap on skip and the intern signs nobody for £50m', async ({ page }) => {
  await seenHowToPlay(page)
  await page.goto('/play')
  await expect(page.getByText('Question 1 of 5')).toBeVisible()

  await page.getByRole('button', { name: 'Skip this question' }).click()

  const stamp = page.getByRole('status').filter({ hasText: /Fee/ })
  await expect(stamp).toContainText('Intern\'s pick')
  await expect(stamp).toContainText('£50m')
  await expect(stamp).toContainText('Intern')
  await expect(page.getByText('Your spend so far')).toBeVisible()
})
