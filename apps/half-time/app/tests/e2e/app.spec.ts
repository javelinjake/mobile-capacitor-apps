import { expect, test } from '@playwright/test'
import { kickOff, openGame } from './player'

// A whole day goes by in each. It takes about 260 frames however fast the pace, so a slow machine needs longer.
test.setTimeout(60_000)

// What the game is about: sit on your hands through half-time and somebody ends up in the dark.
test('doing nothing in the cup final costs you a town @smoke', async ({ page }) => {
  await openGame(page)
  await kickOff(page, /Cup final/, 25)

  await expect(page.getByText(/(?:is|are) dark$/)).toBeVisible({ timeout: 40_000 })

  await expect(page.getByRole('heading', { name: 'Your evening' })).toBeVisible({ timeout: 40_000 })
  await expect(page.getByRole('listitem').filter({ hasText: 'Nobody in the dark' })).toContainText('Not won')
})

// The daily loop: one go, the card to share, and it is still there after closing the game.
test('today’s grid is one go, and its card is kept @smoke', async ({ page }) => {
  await openGame(page)
  await kickOff(page, /Today’s grid/, 25)

  await page.getByRole('button', { name: 'See your card' }).click({ timeout: 40_000 })
  await expect(page.getByRole('button', { name: 'Share this' })).toBeVisible()

  await page.goto('/')
  await page.getByRole('button', { name: /Today’s grid.*towns lit/ }).click()
  await expect(page.getByText(/^I kept \d of 6 towns lit$/)).toBeVisible()
})
