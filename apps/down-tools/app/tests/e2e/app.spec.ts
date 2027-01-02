import { expect, test } from '@playwright/test'

// The game's clock is the browser's: Playwright's fake clock jumps it on. fastForward rather than runFor: runFor would
// play every animation frame of the digging on the way.
test.beforeEach(async ({ page }) => {
  await page.clock.install()
})

test('the hole digs itself, taps pay on top, and what they buy is kept @smoke', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('tap-here')).toBeVisible()
  await expect(page.getByTestId('income')).toContainText('a second')

  // Nobody has touched it, and there is money.
  await page.clock.fastForward(20_000)
  await expect(page.getByTestId('money')).not.toHaveAccessibleName('Money: 0p')

  // Hold the clock while tapping, so a slow machine's taps are no different from a quick one's.
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000)
  for (let taps = 0; taps < 10; taps++)
    await page.getByTestId('dig').click()
  await expect(page.getByTestId('tap-here')).toBeHidden()
  await expect(page.getByTestId('hurry')).not.toHaveAttribute('aria-valuenow', '0')

  const tool = page.getByTestId('buy-tool')
  await page.clock.resume()
  await page.clock.fastForward(60_000)
  await expect(tool).toHaveAttribute('data-can-buy', 'true')
  await tool.click()
  await expect(tool).toContainText('Cocktail stick2')

  await page.reload()
  await expect(tool).toContainText('Cocktail stick2')
})
