import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { change, open, saveOf, setSpeed } from './player'

/** A minute short of the coast, with nothing paid. */
async function nearlyThere(page: Page) {
  await open(page)
  await change(page, { step: 'playing', queue: { place: 3, people: 159_000, arrivals: 200, money: 5000, played: 2580, reached: [0, 60, 360, 1080], bought: ['urn', 'rope', 'hi-vis', 'biscuits'] } })
}

const asked = (page: Page) => page.getByRole('heading', { name: 'You’ve come this far' })

test('it’s offered once at the coast, and then only if they ask', async ({ page }) => {
  // 1. Set up: a minute from the coast. Nothing's asked for on the way
  await nearlyThere(page)
  await expect(page.getByRole('button', { name: 'Restore purchase' })).toBeHidden()
  // 2. Get there. It opens by itself, and the number of upgrades is the real one
  await expect(asked(page)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Another 26 upgrades')).toBeVisible()
  // 3. Close it. The queue's stopped, the money isn't, and it doesn't come back by itself
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('159,999')).toBeVisible()
  await expect(page.getByText('They’ve stopped. Wave them on.')).toBeVisible()
  await expect(page.getByText('0 / s', { exact: true })).toBeVisible()
  const money = (await saveOf(page)).queue.money
  await open(page)
  await expect(page.getByRole('button', { name: 'Wave them on' })).toBeVisible()
  await page.waitForTimeout(1000)
  await expect(asked(page)).toBeHidden()
  const later = await saveOf(page)
  expect(later.queue.people).toBe(159_999)
  expect(later.queue.money).toBeGreaterThan(money)
  // 4. Upgrades still work, and so does asking
  await page.getByRole('button', { name: /£85$/ }).click()
  expect((await saveOf(page)).queue.bought.length).toBe(5)
  await page.getByRole('button', { name: 'Wave them on' }).click()
  await expect(asked(page)).toBeVisible()
})

test('paying opens the rest, and it’s never seen again', async ({ page }) => {
  // 1. Set up: at the price
  await nearlyThere(page)
  await expect(asked(page)).toBeVisible({ timeout: 15_000 })
  // 2. Pay it
  await page.getByRole('button', { name: '£2.99, once' }).click()
  // 3. They're on the beach, and not even the address brings it back
  await expect(page.getByText('Thank you. The rest is open.')).toBeVisible()
  await expect.poll(async () => (await saveOf(page)).queue.place).toBe(4)
  await open(page, '/unlock')
  await expect(page).toHaveURL(/\/$/)
  await expect(asked(page)).toBeHidden()
})

test('waving them on from the doorstep asks as well', async ({ page }) => {
  await open(page)
  await change(page, { step: 'playing', away: { seconds: 28_800, people: 9000, money: 400, onDoorstep: true }, queue: { place: 3, people: 159_999, arrivals: 200, reached: [0, 60, 360, 1080] } })
  await page.getByRole('button', { name: 'Wave them on' }).click()
  await expect(asked(page)).toBeVisible()
  // Closing it goes back to the queue, not to another one of these.
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Wave them on' })).toBeVisible()
  await expect(asked(page)).toBeHidden()
})

test('Restore purchase is in Settings too, and says how it went', async ({ page }) => {
  await open(page, '/settings')
  await page.getByRole('button', { name: 'Restore purchase' }).click()
  await expect(page.getByText('There’s nothing to restore on this store account.')).toBeVisible()
})

test('nothing leaves the phone, from the door to the clerk', async ({ page }) => {
  // 1. Set up: listen for anything going anywhere else
  const elsewhere: string[] = []
  page.on('request', request => new URL(request.url()).hostname === 'localhost' || /^(?:data|blob):/.test(request.url()) ? undefined : elsewhere.push(request.url()))
  await open(page, '/settings')
  await expect(page.getByRole('button', { name: 'Privacy: nothing leaves your phone' })).toBeVisible()
  // 2. Play for a while, look at the price, and tell the clerk something
  await nearlyThere(page)
  await setSpeed(page, 60)
  await expect(asked(page)).toBeVisible({ timeout: 15_000 })
  await change(page, { step: 'clerk', paid: true })
  await open(page)
  await page.getByRole('textbox').fill('My ex to ring')
  await page.getByRole('button', { name: 'That, please' }).click()
  await expect.poll(async () => (await saveOf(page)).ticket?.wanted).toBe('My ex to ring')
  // 3. Check: nobody else has heard a thing
  expect(elsewhere).toEqual([])
})

test('Settings says when counts are on', async ({ page }) => {
  await open(page, '/settings')
  await page.getByRole('button', { name: 'Privacy: nothing leaves your phone' }).click()
  const counts = page.getByRole('switch', { name: 'Send anonymous counts' })
  await expect(counts).not.toBeChecked()
  await counts.click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('button', { name: 'Privacy: anonymous counts are on' })).toBeVisible()
})
