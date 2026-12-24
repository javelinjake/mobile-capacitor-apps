import { expect, test } from '@playwright/test'
import { change, open, saveOf, setSpeed } from './player'

test('joins the queue, buys an urn, and is still there after closing the app @smoke', async ({ page }) => {
  // 1. Set up: the very first time it's opened
  await open(page)
  await expect(page.getByText('Three people are waiting outside a door.')).toBeVisible()
  await page.getByRole('button', { name: 'Join the back' }).click()
  // 2. Tap until somebody joins, then buy the first thing there's money for
  const say = page.getByRole('button', { name: '“Won’t be long now”' })
  await expect(page.getByText('Say it, and more people join')).toBeVisible()
  await say.click()
  await change(page, { queue: { money: 4 } })
  await page.getByRole('button', { name: /Urn/ }).click()
  await expect(page.getByText('Two people: faster. A cup: more money.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Biscuits/ })).toBeVisible()
  // 3. Close it and open it again: straight back to the queue, with the urn
  await page.reload()
  await expect(say).toBeVisible()
  await expect(page.getByRole('button', { name: /Urn/ })).toBeHidden()
})

test('gets to the high street by doing only what the screen offers', async ({ page }) => {
  test.slow()
  // 1. Set up: a new player, with time going twenty times faster
  await open(page)
  await page.getByRole('button', { name: 'Join the back' }).click()
  await setSpeed(page, 20)
  // 2. Tap the big button, and press whatever turns white
  const say = page.getByRole('button', { name: '“Won’t be long now”' })
  const affordable = page.locator('li button[aria-disabled="false"]')
  await expect(async () => {
    await say.click({ timeout: 1_000 })
    while (await affordable.count() > 0)
      await affordable.first().click({ timeout: 1_000 })
    expect((await saveOf(page)).queue.place).toBeGreaterThanOrEqual(2)
  }).toPass({ intervals: [100], timeout: 60_000 })
  // 3. They're there, in about ten minutes of playing
  await expect(page.getByRole('button', { name: 'Out of the high street' })).toBeVisible()
  expect((await saveOf(page)).queue.played).toBeLessThan(12 * 60)
})

test('doesn’t press anything by accident when the buttons move', async ({ page }) => {
  // 1. Set up: one person short of the corner, tapping where the button is outside the door
  await open(page)
  await change(page, { step: 'playing', queue: { people: 38.9, money: 100 } })
  const box = await page.getByRole('button', { name: '“Won’t be long now”' }).boundingBox()
  const at = [box!.x + box!.width / 4, box!.y + box!.height / 2] as const
  // 2. Tap it, which takes the queue round the corner, and tap the same spot again
  await change(page, { queue: { people: 39.8 } })
  await page.mouse.click(...at)
  await expect.poll(async () => (await saveOf(page)).queue.place).toBe(1)
  await page.mouse.click(...at)
  // 3. Nothing was bought and nothing opened
  await expect(page).toHaveURL('/')
  expect((await saveOf(page)).queue.bought).toEqual([])
})
