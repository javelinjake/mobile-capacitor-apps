import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, openGame, playStop, readSave } from './player'

const resultFrom = (name: string, time: string, date = CHRISTMAS_EVE) => `/result?${new URLSearchParams({ date, hands: 'three', time, name })}`

// The other loop: one go a day at the same stop as everybody else, and a table that lasts.
test('today’s stop can be had once, and is in the table when the game is opened again @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Box, box' }).click()
  await playStop(page)
  await expect(page.getByRole('heading', { name: 'Thursday’s stop' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send it to a mate' })).toBeVisible()

  await page.goto('/')
  await expect(page.getByRole('listitem').filter({ hasText: 'You' })).toContainText(/\d\.\d{3}/)
  await expect(page.getByText('done for today')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Box, box' })).toHaveCount(0)
  // Nor by its address.
  await page.goto(`/daily/${CHRISTMAS_EVE}`)
  await expect(page).toHaveURL(/\/table$/)
})

test('walking off is asked first, and is still the go', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Box, box' }).click()
  await expect(page.getByText('Hold the jack')).toBeVisible()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.getByRole('button', { name: 'Walk off' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'You' })).toContainText('Walked off')
})

test('closing the game in the middle does not buy another go', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Box, box' }).click()
  await expect(page.getByText('Hold the jack')).toBeVisible()
  await page.goto('/')
  await expect(page.getByText('done for today')).toBeVisible()
})

test('a mate’s time comes in by link, once, and is the one to beat', async ({ page }) => {
  await openGame(page)
  await page.goto(resultFrom('Priya', '2231'))
  await expect(page.getByText('Priya’s in the table.')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Priya' })).toContainText('2.231')
  await page.goto(resultFrom('Priya', '1900'))
  await expect(page.getByText('Priya’s in there already. It’s one go each.')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Priya' })).toContainText('2.231')
  await page.goto(resultFrom('Tom', 'x'))
  await expect(page.getByRole('listitem').filter({ hasText: 'Tom' })).toContainText('Wheel fell off')
  await page.goto('/')
  // How many lines there are depends on the screen, but whoever is to be beaten is always one of them.
  const lines = page.getByRole('list', { name: 'Today’s times' }).getByRole('listitem')
  await expect(lines.first()).toContainText('Priya')
  await expect(lines.filter({ hasText: 'your go' })).toBeVisible()
})

test('a mate’s time comes in by pasting the message', async ({ page }) => {
  await openGame(page)
  await page.goto(`/daily/${CHRISTMAS_EVE}/table`)
  await page.getByRole('button', { name: 'Add a mate’s time' }).click()
  const box = page.getByRole('textbox', { name: 'Paste the message they sent' })
  await box.fill('Happy Christmas')
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByText('There’s no time in that.')).toBeVisible()
  await box.fill(`2.402. Beat that. Copy this message and paste it in the game: TP.${CHRISTMAS_EVE}.three.2402.Dan`)
  await page.getByRole('button', { name: 'Add it' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Dan' })).toContainText('2.402')
})

test('the first time sent asks for a name, once', async ({ page }) => {
  const parts = { jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 }
  await openGame(page, { dailies: { [CHRISTMAS_EVE]: { made: 1, hands: 'three', parts } } })
  await page.goto(`/daily/${CHRISTMAS_EVE}/result`)
  await page.getByRole('button', { name: 'Send it to a mate' }).click()
  await page.getByRole('textbox', { name: 'First name' }).fill('Sam')
  await page.getByRole('dialog').getByRole('button', { name: 'Send it' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect((await readSave(page)).name).toBe('Sam')
})

test('tomorrow’s stop is not there to be looked at', async ({ page }) => {
  await openGame(page)
  for (const place of ['/daily/2026-12-25', '/daily/2026-12-25/table', '/daily/nonsense']) {
    await page.goto(place)
    await expect(page.getByRole('heading', { name: 'Two Point Two' })).toBeVisible()
  }
})
