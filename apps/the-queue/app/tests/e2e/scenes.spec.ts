import type { Page } from '@playwright/test'
import { LINES, PLACES } from '@ld/the-queue-core'
import { expect, test } from '@playwright/test'
import { change, open, saveOf } from './player'

/** Puts the queue most of the way to the next place, when there's most to draw, with people joining fast. */
async function mostOfTheWay(page: Page, place: number) {
  const people = PLACES[place + 1]!.people * 0.8
  await change(page, { step: 'playing', paid: true, queue: { place, people, arrivals: people / 150, reached: PLACES.slice(0, place + 1).map((_, index) => index * 60) } })
}

/** Everybody in the picture, whichever row they're in. */
const everybody = (page: Page) => page.locator('main svg[role="img"] path[d^="M-8 -41"]')

test('draws every place, with 200 people at most', async ({ page }) => {
  await open(page)
  for (const place of [0, 1, 2, 3, 4, 5]) {
    // 1. Set up: nearly at the end of a place
    await mostOfTheWay(page, place)
    if (place > 0)
      await expect(page.getByRole('button', { name: PLACES[place]!.name })).toBeVisible()
    // 2. Count everybody in the picture
    const people = await everybody(page).count()
    // 3. A crowd, but never too many to draw
    expect(people).toBeGreaterThan(15)
    expect(people).toBeLessThanOrEqual(200)
  }
})

test('stays smooth at the coast with the processor slowed down four times', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can slow its processor down.')
  // 1. Set up: the longest queue on the beach, somebody new every second, and a slow phone
  await open(page)
  await mostOfTheWay(page, 4)
  const chrome = await page.context().newCDPSession(page)
  await chrome.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.waitForTimeout(1_000)
  // 2. Time every frame for five seconds
  const gaps = await page.evaluate(() => new Promise<number[]>((resolve) => {
    const times = [performance.now()]
    const frame = (now: number) => {
      times.push(now)
      if (now - times[0]! < 5_000)
        requestAnimationFrame(frame)
      else
        resolve(times.slice(1).map((time, index) => time - times[index]!))
    }
    requestAnimationFrame(frame)
  }))
  // 3. At least fifty frames a second, and never a stop you'd notice
  expect(gaps.length / 5).toBeGreaterThan(50)
  expect(Math.max(...gaps)).toBeLessThan(150)
})

test('reaching a new place never stops play', async ({ page }) => {
  // 1. Set up: a moment before the high street
  await open(page)
  await change(page, { step: 'playing', queue: { place: 1, people: 599, arrivals: 20, reached: [0, 60] } })
  // 2. Let them get there
  await expect(page.getByRole('button', { name: 'Out of the high street' })).toBeVisible({ timeout: 2_000 })
  // 3. The shops are there, and people are still joining
  await expect(page.getByText('BUTCHER')).toBeVisible()
  const before = (await saveOf(page)).queue.people
  await expect.poll(async () => (await saveOf(page)).queue.people).toBeGreaterThan(before)
})

test('somebody speaks, one at a time', async ({ page }) => {
  // 1. Set up: nobody has spoken yet
  await open(page)
  await change(page, { step: 'playing' })
  // 2. Wait a few seconds
  const line = page.locator('.say')
  await expect(line).toBeVisible({ timeout: 8_000 })
  // 3. One of the lines for outside the door, and only one
  expect(await line.count()).toBe(1)
  expect(LINES[0]).toContain(await line.textContent())
})
