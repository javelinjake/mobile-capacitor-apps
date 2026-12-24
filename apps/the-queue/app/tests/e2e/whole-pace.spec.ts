import { expect, test } from '@playwright/test'
import { change, open, saveOf, setSpeed } from './player'

const REACHED = [0, 60, 360, 1080, 2600]

test('spreads a rumour: the queue drops back, and people arrive faster for good', async ({ page }) => {
  // 1. Set up: some way along the high street
  await open(page)
  await change(page, { step: 'playing', queue: { place: 2, people: 2_800, arrivals: 3, reached: REACHED.slice(0, 3), rumours: ['bus'] } })
  // 2. Read the paper, close it, and look again
  await page.getByRole('button', { name: /^Rumour/ }).click()
  await expect(page.getByRole('heading', { name: 'IT’S CHEESE, SAYS MAN' })).toBeVisible()
  await expect(page.getByText('The queue drops back to 600. After that, people arrive 1.4 times faster, for good. Wait, and it’ll be worth more.')).toBeVisible()
  await page.getByRole('button', { name: 'Not yet' }).click()
  // 3. Closing it cost nothing
  expect((await saveOf(page)).queue.people).toBeGreaterThanOrEqual(2_800)
  // 4. Now spread it: back to 600, faster, and the button's gone
  await page.getByRole('button', { name: /^Rumour/ }).click()
  await page.getByRole('button', { name: 'Spread it' }).click()
  const { queue } = await saveOf(page)
  expect(queue.people).toBeLessThan(700)
  expect(queue.arrivals).toBeGreaterThan(4)
  expect(queue.rumours).toEqual(['bus', 'cheese'])
  await expect(page.getByRole('button', { name: /^Rumour/ })).toBeHidden()
  // 5. And everybody has heard
  await page.getByRole('button', { name: 'Out of the high street' }).click()
  await expect(page.getByText('It’s cheese. Before that, a bus.')).toBeVisible()
  await expect(page.getByText('600 people, you’re here')).toBeVisible()
})

test('comes back after a night away to a queue on the doorstep', async ({ page }) => {
  // 1. Set up: along the bypass, paid for, with the app closed for eight hours
  await open(page)
  await change(page, { step: 'playing', paid: true, queue: { place: 3, people: 62_569, arrivals: 189, reached: REACHED.slice(0, 4) } })
  await page.evaluate(() => globalThis.__theQueueTesting.pretendAway(8 * 60 * 60))
  // 2. Read what happened, closing the app halfway through
  await expect(page.getByText('While you were away, 8 hours')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'They’ve reached the beach' })).toBeVisible()
  await expect(page.getByText(/^97,4\d\d$/)).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'They’ve reached the beach' })).toBeVisible()
  expect((await saveOf(page)).queue).toMatchObject({ people: 159_999, place: 3 })
  // 3. Wave them on, and they go
  await page.getByRole('button', { name: 'Wave them on' }).click()
  await expect(page.getByRole('button', { name: 'To the coast' })).toBeVisible()
})

test('says they’re all still here when they didn’t get anywhere', async ({ page }) => {
  await open(page)
  await change(page, { step: 'playing', queue: { place: 3, people: 10_000, arrivals: 9, reached: REACHED.slice(0, 4) } })
  await page.evaluate(() => globalThis.__theQueueTesting.pretendAway(50 * 60))
  await expect(page.getByRole('heading', { name: 'Still here, all of them' })).toBeVisible()
  await page.getByRole('button', { name: 'Carry on' }).click()
  await expect(page.getByRole('button', { name: 'Along the bypass' })).toBeVisible()
})

test('plays from the door to all the way round, with time sped up', async ({ page }) => {
  test.setTimeout(150_000)
  // 1. Set up: a new player who has paid, with time going 600 times faster
  await open(page)
  await page.getByRole('button', { name: 'Join the back' }).click()
  await change(page, { paid: true })
  await setSpeed(page, 600)
  // 2. Buy whatever turns white, and spread each rumour once it's worth 1.3
  const affordable = page.locator('li button[aria-disabled="false"]')
  const rumour = page.getByRole('button', { name: /^Rumour 1\.[3-5]/ })
  await expect(async () => {
    const isOver = (await saveOf(page)).queue.place === 6
    if (!isOver && await affordable.count() > 0)
      await affordable.first().click({ timeout: 1_000 })
    if (!isOver && await rumour.count() > 0) {
      await rumour.click({ timeout: 1_000 })
      await page.getByRole('button', { name: 'Spread it' }).click({ timeout: 1_000 })
    }
    expect((await saveOf(page)).queue.place).toBe(6)
  }).toPass({ intervals: [50], timeout: 120_000 })
  // 3. The front meets the back, in about the time the table says
  const { queue, step } = await saveOf(page)
  expect(queue.people).toBe(70_000_000)
  expect(queue.played / 60 / 60).toBeGreaterThan(3.5)
  expect(queue.played / 60 / 60).toBeLessThan(8)
  expect(step).toBe('round')
})
