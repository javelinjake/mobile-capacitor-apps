import { expect, test } from '@playwright/test'
import { openGame, packUp, readSave, skipDays } from './player'

const FREE_JOBS_DONE = { day: 6, pot: 300, jobsDone: 4, hasMade: true, soldTo: { pat: 3 } }

test('the game is offered once by itself, on the way to the day after the free jobs', async ({ page }) => {
  await openGame(page, FREE_JOBS_DONE)
  await page.getByRole('button', { name: 'Open the stall' }).click()
  await packUp(page)
  await expect(page.getByText('It comes with the rest of the hall')).toBeVisible()
  await page.getByRole('button', { name: 'Tomorrow' }).click()
  await expect(page.getByRole('heading', { name: 'Mend the rest of it' })).toBeVisible()
  await page.getByRole('button', { name: 'Not now' }).click()

  await expect(page.getByRole('heading', { name: 'Day 7' })).toBeVisible()
  await packUp(page)
  await page.getByRole('button', { name: 'Tomorrow' }).click()
  await expect(page.getByRole('heading', { name: 'Day 8' })).toBeVisible()
  expect((await readSave(page)).unlocked).toBe(false)
})

test('buying it opens the next job', async ({ page }) => {
  await openGame(page, FREE_JOBS_DONE)
  await expect(page.getByText('£300 put by. The next job comes with the rest of the hall.')).toBeVisible()
  await page.getByRole('button', { name: 'The hall' }).click()
  await page.getByRole('button', { name: 'Mend the rest of it' }).click()
  await page.getByRole('button', { name: 'Buy it for £4.99' }).click()
  await page.getByRole('button', { name: 'Open the tea bar, £230' }).click()
  expect(await readSave(page)).toMatchObject({ unlocked: true, jobsDone: 5, pot: 70 })
})

test('the first Sunday is free, and the next one comes with the game', async ({ page }) => {
  await openGame(page, { hasMade: true })
  await page.getByRole('button', { name: 'Sundays' }).click()
  await page.getByRole('button', { name: 'Open the stall' }).click()
  await packUp(page)
  await expect(page.getByRole('heading', { name: 'You took £0' })).toBeVisible()

  await skipDays(page, 7)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Sundays' }).click()
  await page.getByRole('button', { name: 'Get every Sunday' }).click()
  await expect(page.getByRole('button', { name: 'Buy it for £4.99' })).toBeVisible()
})
