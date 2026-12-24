import { expect, test } from '@playwright/test'
import { openEverything, openGame, readSave } from './player'

test('the forty more say what they cost, and open once they are paid for', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'All beaches' }).click()
  await page.getByRole('button', { name: /^Forty more beaches, £3\.99/ }).click()
  await page.getByRole('button', { name: 'Buy it for £3.99' }).click()

  await expect(page.getByText('Thank you. Forty more beaches, and no ads.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Night tides' })).toBeVisible()
  await page.getByRole('button', { name: '41, Lights Out' }).click()
  await expect(page.getByText('Night tides, 1 of 20')).toBeVisible()
  expect((await readSave(page)).unlocked).toBe(true)
})

test('rubbing out progress asks first, and keeps what was paid for', async ({ page }) => {
  await openGame(page)
  await openEverything(page)
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Rub out all my progress' }).click()
  await page.getByRole('button', { name: 'Rub it out' }).click()
  await expect(page.getByText('All gone.')).toBeVisible()
  expect(await readSave(page)).toMatchObject({ unlocked: true, beaches: {} })
})

test('a clip of the last tide can be made and saved', async ({ page }) => {
  test.setTimeout(60_000)
  await openGame(page)
  await page.goto('/beach/first-paddle/clip')
  const share = page.getByRole('button', { name: 'Share', exact: true })
  await expect(share).toBeEnabled({ timeout: 30_000 })
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Save/ }).click()])
  expect(download.suggestedFilename()).toMatch(/^high-tide/)
})
