import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { bringHome, openGame, readSave, setOff, upTo } from './player'

async function leaveThreeOut(page: Page, field: number) {
  await page.goto(`/field/${field}`)
  await setOff(page)
  await bringHome(page, { out: 3 })
  await page.getByRole('button', { name: 'That’ll do' }).click()
}

test('the neighbour goes for nothing once a day, then for one ad', async ({ page }) => {
  await openGame(page, upTo(12, 172))
  await leaveThreeOut(page, 12)
  await expect(page.getByText('Three got left out overnight, so you’re down to 181.')).toBeVisible()
  await page.getByRole('button', { name: 'Ask the neighbour to fetch them Free today' }).click()
  await expect(page.getByText('The neighbour found all three. You’re back up to 184.')).toBeVisible()
  expect((await readSave(page)).flock).toBe(184)

  await page.getByRole('button', { name: 'Next field' }).click()
  await setOff(page)
  await bringHome(page, { out: 2 })
  await page.getByRole('button', { name: 'That’ll do' }).click()
  await page.getByRole('button', { name: 'Ask the neighbour to fetch them Watch one ad' }).click()
  await expect(page.getByRole('button', { name: 'He’s gone to look' })).toBeDisabled()
  await expect(page.getByText('The neighbour found them both.')).toBeVisible()
})

test('going again puts the flock back as it was', async ({ page }) => {
  await openGame(page, upTo(12, 172))
  await leaveThreeOut(page, 12)
  expect((await readSave(page)).flock).toBe(181)
  await page.getByRole('button', { name: 'Again' }).click()
  await expect(page.getByText('0 of 184')).toBeVisible()
  await setOff(page)
  await bringHome(page, { out: 0, seconds: 100 })
  await expect(page.getByRole('img', { name: '2 of 3 stars' })).toBeVisible()
  expect((await readSave(page)).flock).toBe(184)
})

test('No ads is offered after the neighbour’s third trip, once, and he is free after that', async ({ page }) => {
  await openGame(page, { ...upTo(12, 172), neighbour: { uses: 2, freeUsedOn: '2026-12-23', offered: false } })
  await leaveThreeOut(page, 12)
  await page.getByRole('button', { name: 'Ask the neighbour' }).click()
  await page.getByRole('button', { name: 'Next field' }).click()
  await expect(page.getByRole('heading', { name: 'No ads, ever' })).toBeVisible()
  await page.getByRole('button', { name: 'Buy it for £2.99' }).click()

  await expect(page).toHaveURL(/\/field\/13$/)
  expect(await readSave(page)).toMatchObject({ owned: ['no_ads'], neighbour: { offered: true } })
  await setOff(page)
  await bringHome(page, { out: 1 })
  await page.getByRole('button', { name: 'That’ll do' }).click()
  await expect(page.getByRole('button', { name: 'Ask the neighbour to fetch it', exact: true })).toBeVisible()
  await expect(page.getByText(/\bad\b/)).toBeHidden()

  // Mist comes with it.
  await page.goto('/kennel')
  await page.getByRole('button', { name: 'Mist Yours' }).click()
  await page.getByRole('button', { name: 'Run with Mist' }).click()
  expect((await readSave(page)).dog).toBe('mist')
})

test('a dog can be bought, and one that has to be earned says how', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Kennel' }).click()
  await page.getByRole('button', { name: 'Midnight Win 4 trials' }).click()
  await expect(page.getByText('Midnight’s for winning 4 weekly trials. You’ve won none yet.')).toBeVisible()
  await page.getByRole('button', { name: 'Biscuit £1.99' }).click()
  await page.getByRole('button', { name: 'Bring Biscuit home for £1.99' }).click()
  await expect(page.getByText('Biscuit’s moved in.')).toBeVisible()
  await page.getByRole('button', { name: 'Run with Biscuit' }).click()
  await expect(page.getByText('sheep in your flock')).toBeVisible()
  expect(await readSave(page)).toMatchObject({ dog: 'biscuit', owned: ['biscuit'] })
})
