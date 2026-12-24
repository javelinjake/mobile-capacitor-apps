import { expect, test } from '@playwright/test'
import { kickOff, openGame, readSave } from './player'

test('a locked day says what it costs, and opens once it is paid for', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: /Heatwave/ }).click()
  await expect(page.getByRole('heading', { name: 'Nine more days of this' })).toBeVisible()
  await page.getByRole('button', { name: '£4.99, once' }).click()

  await expect(page.getByText('Thank you. Every day’s open.')).toBeVisible()
  await page.getByRole('button', { name: /Heatwave/ }).click()
  await expect(page.getByRole('button', { name: 'Kick off' })).toBeVisible()
  expect((await readSave(page)).unlocked).toBe(true)
})

test('it is offered once after the cup final, and never again', async ({ page }) => {
  await openGame(page)
  await kickOff(page, /Cup final/, 25)
  await page.getByRole('button', { name: 'Next day' }).click({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Not now' }).click()

  await expect(page.getByRole('heading', { name: 'Your evening' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next day' })).toBeHidden()
  await page.getByRole('button', { name: 'All twelve days' }).click()
  await expect(page.getByRole('heading', { name: 'Twelve days' })).toBeVisible()
})
