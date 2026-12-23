import { expect, test } from '@playwright/test'

test('pair two moves, alternate between them and rest after the round', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Start empty workout' }).click()
  await page.getByRole('button', { name: 'Bodyweight Push-ups', exact: true }).click()
  await page.getByRole('link', { name: 'Plan' }).click()
  await page.getByRole('link', { name: 'Add exercise' }).click()
  await page.getByRole('searchbox', { name: 'Search exercises' }).fill('inverted row')
  await page.getByRole('button', { name: 'Bodyweight Inverted row' }).click()
  await page.getByLabel('Change Push-ups').click()
  await page.getByRole('button', { name: 'Superset with Inverted row' }).click()
  await page.getByRole('link', { name: 'Resume workout' }).click()

  await expect(page.getByText('Inverted row straight after, no rest.')).toBeVisible()
  await page.getByRole('button', { name: 'Log set 1' }).dblclick()
  await expect(page.getByText('Push-ups set 1 logged.')).toBeVisible()
  await expect(page.getByRole('timer')).toHaveCount(0)
  // The second tap landed on the next move's button, and logged nothing.
  await page.waitForTimeout(700)
  await expect(page.getByRole('heading', { name: 'Inverted row. Set 1.' })).toBeVisible()
  await page.getByRole('button', { name: 'Log set 1' }).click()
  await expect(page.getByRole('heading', { name: 'Round 1 done. Take a breather.' })).toBeVisible()
  await page.getByRole('button', { name: 'Next: Push-ups' }).click()
  await expect(page.getByRole('heading', { name: 'Push-ups. Set 2.' })).toBeVisible()
})
