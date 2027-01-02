import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const HOUR = 3_600_000

interface Hook { __downToolsPlaytest: { advance: (ms: number) => Promise<void>, course: (course: number) => void, change: (change: (dig: Dig) => Dig) => void } }
interface Dig { money: number, seed: number, shelf: Record<string, number> }
const advance = (page: Page, ms: number) => page.evaluate(time => (globalThis as unknown as Hook).__downToolsPlaytest.advance(time), ms)
const goTo = (page: Page, course: number) => page.evaluate(at => (globalThis as unknown as Hook).__downToolsPlaytest.course(at), course)
const give = (page: Page, sum: number) => page.evaluate(money => (globalThis as unknown as Hook).__downToolsPlaytest.change(dig => ({ ...dig, money })), sum)

/** Drawn a few times a second, as the Still setting does: these are about the game, and a machine with no graphics card is slow to draw it. */
async function open(page: Page) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('down-tools-prefs', JSON.stringify({ quality: 'still' })))
  await page.goto('/')
  await expect(page.getByTestId('hud')).toBeVisible()
  return errors
}

test('hiring the crew brings them in, and each brings in money by the second', async ({ page }) => {
  const errors = await open(page)
  await give(page, 5000)
  await page.getByTestId('tab-crew').click()
  await page.getByTestId('buy-mole').click()
  await expect(page.getByTestId('buy-mole')).toContainText('a second')
  await page.getByTestId('buy-dogs').click()
  await expect(page.getByTestId('buy-dogs')).toContainText('a second')
  // One at a time, ten at a time.
  await page.getByRole('radio', { name: '×10' }).click()
  await expect(page.getByTestId('buy-mole')).toContainText('for 10')
  await expect(page.getByTestId('hole')).toHaveAttribute('data-drawn', 'true')
  expect(errors).toEqual([])
})

test('time away is paid once, with a report', async ({ page }) => {
  await open(page)
  await goTo(page, 30)
  await advance(page, 2 * HOUR)
  const report = page.getByTestId('away')
  await expect(report).toContainText('They kept digging')
  await expect(report).toContainText('You were away for 2 hours.')
  await expect(report).toContainText('Things found')
  await page.getByTestId('away-done').click()
  await expect(report).toBeHidden()
  await page.reload()
  await expect(page.getByTestId('hud')).toBeVisible()
  await expect(report).toBeHidden()
})

test('what is dug up goes on the shelf, and can be looked at', async ({ page }) => {
  await open(page)
  await goTo(page, 200)
  await advance(page, HOUR)
  await page.getByTestId('away-done').click()
  await page.getByTestId('tab-shelf').click()
  const first = page.getByTestId('panel').getByRole('button', { name: /stars$/ }).first()
  const name = (await first.getAttribute('aria-label'))!.split(',')[0]!
  await first.click()
  await expect(page.getByTestId('shelf-card')).toContainText(name)
})

test('filling the hole in asks first, teaches something, and keeps the shelf', async ({ page }) => {
  await open(page)
  await goTo(page, 200)
  await page.evaluate(() => (globalThis as unknown as Hook).__downToolsPlaytest.change(dig => ({ ...dig, shelf: { marbles: 4 } })))
  await page.getByTestId('tab-hole').click()
  await page.getByTestId('fill-in').click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByTestId('depth')).not.toHaveText(/^0/)
  await page.getByTestId('fill-in').click()
  await page.getByRole('button', { name: 'Fill it in', exact: true }).click()
  await expect(page.getByTestId('stratum')).toHaveText('Topsoil')
  await page.getByTestId('tab-hole').click()
  await expect(page.getByTestId('know-how')).toHaveText(/^[1-9]/)
  await page.getByTestId('buy-arms').click()
  await expect(page.getByTestId('buy-arms')).toContainText('Bigger arms1')
  await page.getByTestId('tab-shelf').click()
  await expect(page.getByRole('button', { name: 'Three marbles, 2 stars' })).toBeEnabled()
})

test('the other side is the end of the hole, said once, and opens the Moon', async ({ page }) => {
  await open(page)
  await goTo(page, 100_000)
  await advance(page, HOUR)
  const through = page.getByTestId('through')
  await expect(through).toContainText('You came out of the other side')
  await page.getByTestId('through-done').click()
  await expect(through).toBeHidden()
  await page.getByTestId('away-done').click()
  await page.getByTestId('tab-hole').click()
  await page.getByRole('radio', { name: 'The Moon' }).click()
  await page.getByTestId('fill-in').click()
  await page.getByRole('button', { name: 'Fill it in', exact: true }).click()
  await expect(page.getByTestId('stratum')).toHaveText(/Moon/)
})

test('settings open over the hole and close with the cross, and starting again asks first', async ({ page }) => {
  await open(page)
  await give(page, 5000)
  await page.getByRole('link', { name: 'Settings' }).click()
  const sheet = page.getByRole('region', { name: 'Settings' })
  await sheet.getByRole('button', { name: /^Start again/ }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByTestId('money')).toContainText('£5.0')
})

test('fits a 320-wide phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page)
  await goTo(page, 300)
  for (const tab of ['tools', 'crew', 'kit', 'shelf', 'hole']) {
    await page.getByTestId(`tab-${tab}`).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), tab).toBeLessThanOrEqual(320)
    expect(await page.getByTestId('panel').evaluate(panel => [...panel.querySelectorAll('button')].every(button => button.getBoundingClientRect().right <= 320)), tab).toBe(true)
  }
  // The money and the depth are both there to read, side by side.
  const [money, depth] = await Promise.all(['money', 'depth'].map(id => page.getByTestId(id).boundingBox()))
  expect(money!.x + money!.width).toBeLessThanOrEqual(depth!.x + 1)
})
