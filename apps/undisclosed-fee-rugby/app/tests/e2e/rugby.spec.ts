import { expect, test } from '@playwright/test'
import { seenHowToPlay, signAll } from './helpers'

// The rugby edition on the mock: its words, its people and its questions reach the shared screens.

test('a new player plays today\'s five rugby questions', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Undisclosed' })).toBeVisible()
  await expect(page.getByText('The daily rugby quiz where cheap wins')).toBeVisible()
  await expect(page.getByText(/football/i)).toHaveCount(0)
  await page.getByRole('link', { name: 'Play today\'s five' }).click()

  await expect(page.getByRole('heading', { name: '5 questions a day' })).toBeVisible()
  await expect(page.getByText(/a player or a coach/)).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('list', { name: 'What an answer costs' }).getByText('Free agent')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()

  // The suggestions are rugby's people.
  const box = page.getByRole('combobox', { name: 'Your answer' })
  await box.fill('Jonny Wilk')
  await expect(page.getByRole('option', { name: /Jonny Wilkinson/ })).toBeVisible()
  await box.fill('')

  await signAll(page)
  await page.getByRole('link', { name: 'See your window' }).click()
  await expect(page.getByText('Total spend')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Your signings' }).getByRole('listitem')).toHaveCount(5)
})

test('one tap on skip and the intern signs nobody for £50m', async ({ page }) => {
  await seenHowToPlay(page)
  await page.goto('/play')
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
  await page.getByRole('button', { name: 'Skip this question' }).click()
  const stamp = page.getByRole('status').filter({ hasText: /Fee/ })
  await expect(stamp).toContainText('£50m')
  await expect(page.getByText('Your spend so far')).toBeVisible()
})
