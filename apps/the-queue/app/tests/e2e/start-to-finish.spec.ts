import { expect, test } from '@playwright/test'
import { open, saveOf, setSpeed } from './player'

/** The whole game in one go, by pressing what's on the screen. The ending runs at its own speed, so it takes two minutes. */
test('plays from Start to After the ending, with time sped up', async ({ page }) => {
  test.setTimeout(240_000)
  // 1. Set up: a new player who hasn't paid, with time going 600 times faster
  await open(page)
  await page.getByRole('button', { name: 'Join the back' }).click()
  await setSpeed(page, 600)

  // 2. Buy whatever turns white, spread each rumour once it's worth 1.3, and pay when it's asked for
  const affordable = page.locator('li button[aria-disabled="false"]')
  const rumour = page.getByRole('button', { name: /^Rumour 1\.[3-5]/ })
  const price = page.getByRole('button', { name: '£2.99, once' })
  let timesAsked = 0
  await expect(async () => {
    const isOver = (await saveOf(page)).queue.place === 6
    if (!isOver && await price.count() > 0) {
      timesAsked += 1
      await price.click({ timeout: 1_000 })
    }
    if (!isOver && await affordable.count() > 0)
      await affordable.first().click({ timeout: 1_000 })
    if (!isOver && await rumour.count() > 0) {
      await rumour.click({ timeout: 1_000 })
      await page.getByRole('button', { name: 'Spread it' }).click({ timeout: 1_000 })
    }
    expect((await saveOf(page)).queue.place).toBe(6)
  }).toPass({ intervals: [50], timeout: 120_000 })

  // 3. The front meets the back in about the time the table says, having been asked for money once
  const { queue, step } = await saveOf(page)
  expect(step).toBe('round')
  expect(queue.people).toBe(70_000_000)
  expect(queue.played / 60 / 60).toBeGreaterThan(3.5)
  expect(queue.played / 60 / 60).toBeLessThan(8)
  expect(timesAsked).toBe(1)

  // 4. The last five lines, the silence, the door, the clerk and the stamp
  await expect(page.getByRole('heading', { name: 'You’re next' })).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Go in' }).click()
  await page.getByLabel('Tell her').fill('A sit down')
  await page.getByRole('button', { name: 'That, please' }).click()
  await expect(page.getByText('She’s already looking past you.')).toBeVisible()
  await expect(page.getByText('A sit down')).toBeVisible()

  // 5. All the way back down the queue, to four people outside a door
  await page.getByRole('button', { name: 'Join the back' }).click()
  await expect(page.getByText('Four people are waiting outside a door.')).toBeVisible({ timeout: 90_000 })
  await expect(page.getByText('You know what for.')).toBeVisible()
  expect((await saveOf(page)).step).toBe('after')
})
