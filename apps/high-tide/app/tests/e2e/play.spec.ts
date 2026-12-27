import { expect, test } from '@playwright/test'
import { tideSum } from '../../src/lib/tide/tide-sum'
import { drag, drawRealSlowly, letTheTideIn, ONE_WALL, openEverything, openGame, readSave, sumInBrowser, waitForTheEnd } from './player'

// A whole tide comes in and goes out in each.
test.setTimeout(60_000)

// What the game is: one drag, one tide, and the castle is still there.
test('one wall saves the first castle, and opens the second beach @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Beach 1: First Paddle' }).click()
  await drag(page, ONE_WALL)
  await expect(page.getByText('9 scoops left').first()).toBeVisible()

  await letTheTideIn(page)
  await waitForTheEnd(page, 'Still standing')
  await expect(page.getByRole('img', { name: '3 stars' })).toBeVisible()

  await page.getByRole('button', { name: 'Next beach' }).click()
  await expect(page.getByText('Beach 2 of 40')).toBeVisible()
  // All of this was the flat picture. A mistake in the lifelike one shows nowhere but here: a phone is just given the flat one.
  expect(await drawRealSlowly(page)).toBe('real')
})

test('the lifelike picture is drawn, and goes back to the flat one on a phone that cannot keep up', async ({ page }) => {
  test.setTimeout(90_000)
  await openGame(page)
  await page.goto('/beach/first-paddle')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-picture', 'flat')
  const colours = () => canvas.evaluate((element: HTMLCanvasElement) => {
    const { data } = element.getContext('2d')!.getImageData(0, element.height / 2, element.width, 60)
    return new Set(new Uint32Array(data.buffer)).size
  })
  const flat = await colours()
  await drawRealSlowly(page)
  await expect(canvas).toHaveAttribute('data-picture', 'real')
  await expect.poll(colours, { timeout: 15_000 }).toBeGreaterThan(flat * 5)
  // This computer has no graphics chip, so it is exactly such a phone.
  await expect(canvas).toHaveAttribute('data-picture', 'flat', { timeout: 60_000 })
})

test('digging nothing loses the castle, says why, and another go is on clean sand', async ({ page }) => {
  await openGame(page)
  await page.goto('/beach/first-paddle')
  // Too far to the side to stop anything.
  await drag(page, { x1: 30, y1: 560, x2: 80, y2: 560 })
  await letTheTideIn(page)
  await waitForTheEnd(page, 'Washed away')
  await expect(page.getByText(/^It went on wave \w+ of four\./)).toBeVisible()

  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('10 scoops left').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()
})

test('what was dug can be asked for, and is gone from a beach opened again later', async ({ page }) => {
  await openGame(page)
  await page.goto('/beach/first-paddle')
  await drag(page, ONE_WALL)
  await letTheTideIn(page)
  await waitForTheEnd(page, 'Still standing')
  await page.getByRole('button', { name: 'Keep my digging' }).click()
  await expect(page.getByText('9 scoops left').first()).toBeVisible()

  await letTheTideIn(page)
  await waitForTheEnd(page, 'Still standing')
  await page.goto('/beach/first-paddle')
  await expect(page.getByText('10 scoops left').first()).toBeVisible()
})

test('a whole beach can be played from the keyboard', async ({ page }) => {
  await openGame(page)
  await page.goto('/beach/first-paddle')
  await expect(page.getByRole('application')).toBeVisible()
  const { digging } = (await readSave(page)).beaches['first-paddle'] ?? {}
  expect(digging ?? '').toBe('')
  // The spade starts at the middle of the sand. Up in front of the castle, then one wall from left to right.
  for (const key of ['ArrowUp', 'ArrowLeft', 'Space', 'Shift+ArrowRight', 'Shift+ArrowRight', 'Space'])
    await page.keyboard.press(key)
  await expect(page.getByText('9 scoops left').first()).toBeVisible()
  await page.keyboard.press('u')
  await expect(page.getByText('10 scoops left').first()).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('t')
  await waitForTheEnd(page, 'Washed away')
})

test('it can be played with taps instead of drags', async ({ page }) => {
  await openGame(page)
  const { settings } = await readSave(page)
  await openGame(page, { settings: { ...settings, tapInstead: true } })
  await page.goto('/beach/first-paddle')
  await drag(page, { ...ONE_WALL, x2: ONE_WALL.x1 })
  await expect(page.getByText('10 scoops left').first()).toBeVisible()
  await drag(page, { ...ONE_WALL, x1: ONE_WALL.x2 })
  await expect(page.getByText('9 scoops left').first()).toBeVisible()
})

test('digging is still there after the game is closed', async ({ page }) => {
  await openGame(page)
  await page.goto('/beach/first-paddle')
  await drag(page, ONE_WALL)
  await expect(page.getByText('9 scoops left').first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('9 scoops left').first()).toBeVisible()
})

test('with less movement the tide comes one picture at a time', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openGame(page)
  await page.goto('/beach/first-paddle')
  await drag(page, ONE_WALL)
  await letTheTideIn(page)
  await expect(page.getByRole('heading', { name: 'Wave 2 of 4' })).toBeVisible()
  await waitForTheEnd(page, 'Still standing')
})

// The daily table replays everybody's scoops, so every phone has to agree to the last drop.
test('this browser’s water is the same as Node’s', async ({ page }) => {
  await openGame(page)
  const digging = [{ dig: false, ...ONE_WALL }, { dig: true, x1: 90, y1: 330, x2: 150, y2: 365 }]
  for (const beach of ['first-paddle', 'side-swell', 'stepping-stones', 'washing-machine', 'moonrise', 'the-stream'])
    expect(await sumInBrowser(page, beach, digging), beach).toBe(tideSum(beach, digging))
})

test('a link from a mate opens a beach they have not got to, and nothing else does', async ({ page }) => {
  await openGame(page)
  await page.goto('/beach/side-swell?mate=1')
  await expect(page.getByRole('heading', { name: 'Side Swell' })).toBeVisible()
  await page.goto('/beach/side-swell')
  await expect(page.getByRole('heading', { name: 'Beaches' })).toBeVisible()
  await openEverything(page)
  await page.goto('/beach/side-swell')
  await expect(page.getByRole('heading', { name: 'Side Swell' })).toBeVisible()
})
