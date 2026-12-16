import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const HOUR = 3_600_000

interface Hook { __sbgpPlaytest: { advance: (ms: number) => Promise<void>, grant: (coins: number) => void } }
const advance = (page: Page, ms: number) => page.evaluate(time => (globalThis as unknown as Hook).__sbgpPlaytest.advance(time), ms)
const grant = (page: Page, coins: number) => page.evaluate(sum => (globalThis as unknown as Hook).__sbgpPlaytest.grant(sum), coins)

test('every track can be built, one after another, and the race survives each change', async ({ page }) => {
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
  // Nothing left to build: it says so, and no button pretends otherwise.
  await expect(page.getByTestId('all-built')).toBeVisible()
  await expect(page.getByTestId('build-track')).toBeHidden()
  await expect(page.locator('canvas')).toBeVisible()
  expect(errors).toEqual([])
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
