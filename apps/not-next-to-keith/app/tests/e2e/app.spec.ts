import { expect, test } from '@playwright/test'
import { drag, middleOf, openGame, openToday, seatEverybody, TODAYS_WEDDING } from './player'

// The first thing anybody does in the game: one drag, and Chloe and Marcus are married.
test('dragging Keith to the last chair finishes the first wedding @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Seat them' }).click()
  await expect(page.getByText('Drag Keith over there, love.')).toBeVisible()

  await drag(page, await middleOf(page, '[data-guest="keith"]'), await middleOf(page, '[data-chair="4"]'))

  await expect(page.getByRole('heading', { name: 'Nobody’s crying' })).toBeVisible()
})

// The whole daily loop: seat everybody, get the verdict, go home to a run of one.
test('finishing today’s wedding starts a run @smoke', async ({ page }) => {
  await openToday(page)
  await seatEverybody(page, TODAYS_WEDDING)

  await expect(page.getByRole('heading', { name: 'Nobody’s crying' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  await expect(page.getByText('1 wedding running')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Share the damage' })).toBeVisible()

  // And it is still there after closing the game.
  await page.reload()
  await expect(page.getByText('1 wedding running')).toBeVisible()
})
