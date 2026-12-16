import { expect, test } from '@playwright/test'

// The game's clock is the browser's: Playwright's fake clock jumps it on, so a 24-second start takes no time at all.
// fastForward rather than runFor: runFor would play every animation frame of the race on the way.
test.beforeEach(async ({ page }) => {
  await page.clock.install()
})

test('the first laps pay, a second car joins, and a purchase is kept @smoke', async ({ page }) => {
  await page.goto('/')
  const wallet = page.getByTestId('wallet')
  await expect(page.getByTestId('first-caption')).toContainText('Each lap earns 3 credits')
  await expect(wallet).toContainText('0')

  // Car #04 laps in 12 seconds: the first payout.
  await page.clock.fastForward(12_250)
  await expect(page.getByLabel('3 credits', { exact: true })).toBeVisible()

  // The second lap opens the duel: car #17 joins and the timing tower appears.
  await page.clock.fastForward(12_000)
  await expect(page.getByRole('list', { name: 'Running order' }).getByRole('listitem')).toHaveCount(2)
  await expect(page.getByLabel('6 credits', { exact: true }).first()).toBeVisible()

  // The yellow button buys the first motor level, and the save keeps it.
  await page.getByTestId('primary-action').click()
  await expect(page.getByLabel('0 credits', { exact: true })).toBeVisible()
  await expect(page.getByTestId('first-caption')).toBeHidden()
  await page.reload()
  await page.getByRole('link', { name: 'Garage' }).click()
  await expect(page.getByRole('heading', { name: 'Motor I', exact: true })).toBeVisible()
})
