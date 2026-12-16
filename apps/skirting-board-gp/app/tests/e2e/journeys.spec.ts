import { expect, test } from '@playwright/test'

const HOUR = 3_600_000

test('menus open over the race and close from the dock, the cross and Escape', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()

  await page.getByRole('link', { name: 'Garage' }).click()
  const garage = page.getByRole('region', { name: 'Garage' })
  await expect(garage).toBeVisible()
  await expect(page.getByTestId('hud')).toBeVisible()
  // Tapping the open tab closes its sheet.
  await page.getByRole('link', { name: 'Garage' }).click()
  await expect(garage).toBeHidden()

  await page.getByRole('link', { name: 'Track' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('region', { name: 'Track' })).toBeHidden()

  await page.getByRole('link', { name: 'Settings' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Settings' })).toBeHidden()
  await expect(page).toHaveURL(/\/$/)

  // A locked tab says how it opens instead of going anywhere. It is marked aria-disabled, which Playwright will not
  // click unless forced; a finger still can.
  await page.getByRole('button', { name: /Research, locked/ }).click({ force: true })
  await expect(page.getByText('Opens after your first move.')).toBeVisible()
})

test('time away is paid once, with a summary', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  await page.evaluate(ms => (globalThis as unknown as { __sbgpPlaytest: { advance: (ms: number) => Promise<void> } }).__sbgpPlaytest.advance(ms), HOUR)
  const summary = page.getByTestId('return-summary')
  await expect(summary).toContainText('Welcome back')
  await expect(summary).toContainText('1 h')
  await page.getByRole('button', { name: 'Keep racing' }).click()
  await expect(summary).toBeHidden()
  await page.reload()
  await expect(page.getByTestId('hud')).toBeVisible()
  await expect(summary).toBeHidden()
})

test('fits a 320-wide phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await expect(page.getByTestId('primary-action')).toBeVisible()
  await expect(page.getByTestId('wallet')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('link', { name: 'Garage' }).click()
  await expect(page.getByTestId('upgrade-motor')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
