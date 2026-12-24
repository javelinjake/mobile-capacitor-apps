import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, drag, letTheTideIn, ONE_WALL, openGame, readSave } from './player'

test.setTimeout(60_000)

const PRIYA = `/result?${new URLSearchParams({ date: CHRISTMAS_EVE, name: 'Priya', digging: '' })}`

// The other loop: the same sand for everybody, as many goes as they like, and a table that lasts.
test('a go at today’s beach is in the table when the game is opened again @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: /^Today’s beach/ }).click()
  await page.getByRole('button', { name: 'Have a go' }).click()
  await drag(page, ONE_WALL)
  await letTheTideIn(page)
  await expect(page.getByRole('heading', { name: /Still standing|Washed away/ })).toBeVisible({ timeout: 25_000 })

  await page.goto('/today')
  await expect(page.getByRole('listitem').filter({ hasText: 'You' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Have another go' })).toBeVisible()
})

test('a mate’s go comes in by link, and is worked out here', async ({ page }) => {
  await openGame(page)
  await page.goto(PRIYA)
  await expect(page.getByText('Priya’s in the table.')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Priya' })).toContainText('Washed away')
  // A second time does not put them in twice.
  await page.goto(PRIYA)
  await expect(page.getByRole('listitem').filter({ hasText: 'Priya' })).toHaveCount(1)
})

test('a mate’s go comes in by pasting the message', async ({ page }) => {
  await openGame(page)
  await page.goto('/today')
  await page.getByRole('button', { name: 'Add a mate’s go' }).click()
  const box = page.getByRole('textbox', { name: 'Paste the message they sent' })
  await box.fill('Happy Christmas')
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByText('There’s no result in that.')).toBeVisible()
  await box.fill(`Your turn. Copy this message and paste it in the game: HT.${CHRISTMAS_EVE}..Dev`)
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Dev' })).toBeVisible()
})

test('the first go sent asks for a name, once', async ({ page }) => {
  await openGame(page, { dailies: { [CHRISTMAS_EVE]: { tides: 1, stars: 0, lostOn: 3, lostDigging: '' } } })
  await page.goto('/today')
  await page.getByRole('button', { name: 'Send my go' }).click()
  await page.getByRole('textbox', { name: 'First name' }).fill('Sam')
  await page.getByRole('dialog').getByRole('button', { name: 'Send my go' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect((await readSave(page)).name).toBe('Sam')
})

test('tomorrow’s beach is not there to be looked at', async ({ page }) => {
  await openGame(page)
  await page.goto('/today/2026-12-25')
  await expect(page.getByText(/^Thursday 24 December\./)).toBeVisible()
})
