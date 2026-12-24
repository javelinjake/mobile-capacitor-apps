import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const HOUR = 3_600_000

interface Hook { __sbgpPlaytest: { advance: (ms: number) => Promise<void>, grant: (coins: number) => void, room: (room: string) => void, house: () => void } }
const advance = (page: Page, ms: number) => page.evaluate(time => (globalThis as unknown as Hook).__sbgpPlaytest.advance(time), ms)
const grant = (page: Page, coins: number) => page.evaluate(sum => (globalThis as unknown as Hook).__sbgpPlaytest.grant(sum), coins)
const skipTo = (page: Page, room: string) => page.evaluate(id => (globalThis as unknown as Hook).__sbgpPlaytest.room(id), room)
const winHouse = (page: Page) => page.evaluate(() => (globalThis as unknown as Hook).__sbgpPlaytest.house())

test('every bedroom track can be built, one after another, up to the first race', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  for (const [name, price] of [['Build the flyover', 2000], ['Go under the desk', 36_000], ['Open the hallway', 260_000]] as const) {
    await grant(page, price)
    const build = page.getByTestId('build-track')
    await expect(build).toContainText(name)
    await build.click()
    await page.getByTestId('tap-surface').click()
  }
  // The next room waits on a race, and that is what the button offers.
  await expect(page.getByTestId('race-day')).toContainText('Race day: Straight sprint')
  await expect(page.getByTestId('build-track')).toBeHidden()
  await expect(page.locator('canvas')).toBeVisible()
  expect(errors).toEqual([])
})

test('winning a race pays its prize, gives the perk and opens the next room', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await skipTo(page, 'bedroom')
  await page.getByTestId('race-day').click()
  const sheet = page.getByRole('region', { name: 'Straight sprint' })
  await sheet.getByRole('radio', { name: /^Speed/ }).check({ force: true })
  await page.getByTestId('start-race').click()
  await expect(sheet).toBeHidden()
  await expect(page.getByTestId('race-hud')).toContainText('Lap 1/2')
  // Taps push the car once the lights are out.
  await expect(page.getByTestId('start-lights')).toBeHidden()
  await page.getByTestId('tap-surface').click()
  await expect(page.getByTestId('push')).not.toHaveAttribute('aria-valuenow', '0')
  await page.getByRole('button', { name: 'Skip to finish' }).click()

  const result = page.getByTestId('race-result')
  await expect(result).toContainText('1st, gold')
  await expect(result.getByTestId('perk')).toContainText('Quick charge')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByTestId('next-track').or(page.getByTestId('build-track'))).toContainText('Landing')

  // Kept: the season lists the medal, and the room's other two races are open now.
  await page.reload()
  await page.getByTestId('season').click()
  await expect(page.getByTestId('race-bedroom-1')).toContainText('Gold')
  await expect(page.getByTestId('race-bedroom-2')).toBeVisible()
})

test('a race can be left, and nothing is lost or kept', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await skipTo(page, 'kitchen')
  await page.getByTestId('race-day').click()
  await page.getByTestId('start-race').click()
  await expect(page.getByTestId('race-panel')).toBeVisible()
  // The panel is as tall as the one it covers: the track does not move.
  const [race, build] = [await page.getByTestId('race-panel').boundingBox(), await page.getByTestId('build-panel').boundingBox()]
  expect(race).toEqual(build)
  await page.getByRole('button', { name: 'Leave race' }).click()
  await expect(page.getByTestId('race-panel')).toBeHidden()
  await expect(page.getByTestId('race-result')).toBeHidden()
  await expect(page.getByTestId('race-day')).toContainText('Tile sprint')
})

test('choosing the last answer on the race sheet moves nothing behind it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await skipTo(page, 'study')
  const before = await page.getByTestId('hud').boundingBox()
  await page.getByTestId('race-day').click()
  await page.getByText('Short cut', { exact: true }).click()
  await expect(page.getByRole('radio', { name: /^Short cut/ })).toBeChecked()
  expect(await page.getByTestId('hud').boundingBox()).toEqual(before)
})

test('a link to a race that is not open goes back to the house', async ({ page }) => {
  await page.goto('/race/cup-1')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('hud')).toBeVisible()
})

test('the house cup ends the season once, and moving day asks first', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await skipTo(page, 'cup')
  await page.getByTestId('race-day').click()
  await page.getByTestId('start-race').click()
  await page.getByRole('button', { name: 'Skip to finish' }).click()
  await expect(page.getByTestId('season-end')).toBeHidden()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByTestId('season-end')).toContainText('House cup')
  await page.getByRole('button', { name: 'Keep racing' }).click()
  await expect(page.getByTestId('season-end')).toBeHidden()
  await page.reload()
  await expect(page.getByTestId('hud')).toBeVisible()
  await expect(page.getByTestId('season-end')).toBeHidden()

  await advance(page, 24 * HOUR)
  await page.getByRole('button', { name: 'Keep racing' }).click()
  await page.getByTestId('season').click()
  await page.getByRole('radio', { name: 'House', exact: true }).click()
  const move = page.getByRole('button', { name: /^Move for/ })
  await move.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(move).toBeVisible()
  await move.click()
  await page.getByRole('button', { name: 'Move house' }).click()
  await expect(page.getByTestId('upgrade-motor')).toHaveAccessibleName(/level 0/)
})

test('the tour goes from home to the first house, with a gadget on the car, and on to the next', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await winHouse(page)
  await page.getByRole('button', { name: 'Keep racing' }).click()

  // Asked first, and Cancel leaves everything where it was.
  await page.getByTestId('move-on').click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByTestId('move-on').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Go on tour' }).click()
  const arrival = page.getByTestId('arrival')
  await expect(arrival).toContainText('Number 12')
  await expect(arrival.getByTestId('reward')).toContainText('Wide tyres')
  await page.getByRole('button', { name: 'Start racing' }).click()
  await expect(page.getByTestId('upgrade-motor')).toHaveAccessibleName(/level 0/)

  // A race there is against whoever lives in the house, and any medal counts.
  await skipTo(page, 'club')
  await page.getByTestId('race-day').click()
  const gadget = page.getByTestId('gadgets').getByRole('checkbox', { name: /Wide tyres/ })
  await expect(gadget).toBeChecked()
  await gadget.uncheck({ force: true })
  await gadget.check({ force: true })
  await page.getByTestId('start-race').click()
  await expect(page.getByTestId('race-panel')).toContainText('Nell')
  await page.getByRole('button', { name: 'Skip to finish' }).click()
  await expect(page.getByTestId('race-result')).toContainText('Games room sprint')
  await page.getByRole('button', { name: 'Continue' }).click()

  // Kept over a reload, with the jobs and the gadget behind the trophy.
  await page.reload()
  await page.getByTestId('season').click()
  await expect(page.getByTestId('house-card')).toContainText('House 1 of 36')
  await page.getByRole('radio', { name: 'Tools' }).check({ force: true })
  await expect(page.getByTestId('job')).toHaveCount(3)
  await expect(page.getByTestId('gadget-wide-tyres')).toContainText('On the car')
  await page.getByRole('button', { name: 'Close' }).click()

  await winHouse(page)
  await page.getByTestId('move-on').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Move on' }).click()
  await expect(arrival).toContainText('House 2 of 36')
  await expect(arrival.getByTestId('reward')).toContainText('Hill gear')
})

test('things appear in their own places: nothing moves', async ({ page }) => {
  await page.goto('/')
  const turbo = page.getByTestId('turbo')
  await expect(page.getByTestId('hud')).toBeVisible()
  const before = await turbo.boundingBox()
  await grant(page, 1000)
  await expect(page.getByTestId('upgrade-sponsor')).toBeVisible()
  await expect(page.getByTestId('next-track')).toBeVisible()
  expect(await turbo.boundingBox()).toEqual(before)
  const motor = page.getByTestId('upgrade-motor')
  // Under the turbo bar's left edge once it has popped in, and back there after a press has sunk it.
  const left = async () => Math.round((await motor.boundingBox())!.x)
  await expect.poll(left).toBe(Math.round(before!.x))
  await motor.click()
  await expect.poll(left).toBe(Math.round(before!.x))
})

test('settings open over the race and close with the cross and Escape', async ({ page }) => {
  await page.goto('/')
  const sheet = page.getByRole('region', { name: 'Settings' })
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(sheet.getByText('Sound')).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(sheet).toBeHidden()
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(page).toHaveURL(/\/$/)
})

test('time away is paid once, with a summary', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await advance(page, HOUR)
  const summary = page.getByTestId('return-summary')
  await expect(summary).toContainText('Welcome back')
  await expect(summary).toContainText('1 h')
  await page.getByRole('button', { name: 'Keep racing' }).click()
  await expect(summary).toBeHidden()
  await page.reload()
  await expect(page.getByTestId('hud')).toBeVisible()
  await expect(summary).toBeHidden()
})

test('fits a 320-wide phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await grant(page, 1000)
  await expect(page.getByTestId('next-track')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const sponsor = (await page.getByTestId('upgrade-sponsor').boundingBox())!
  expect(sponsor.y + sponsor.height).toBeLessThanOrEqual(568)
})
