import { expect, test } from '@playwright/test'

/**
 * A new game's luck is drawn from the moment it starts. This one has no lucky tap in its first fifteen. About one start in
 * 170 has four, which earns enough to show the new car early.
 */
const NEW_GAME_AT = new Date('2026-01-01T12:00:00.000Z')

// The game's clock is the browser's: Playwright's fake clock jumps it on. fastForward rather than runFor: runFor would
// play every animation frame of the race on the way.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: NEW_GAME_AT })
  // The date stays put however long the page takes to load, so the new game is always the same one. Its race still runs.
  await page.clock.setFixedTime(NEW_GAME_AT)
})

test('tapping the track earns coins, which buy the first upgrade, and both are kept @smoke', async ({ page }) => {
  await page.goto('/')
  const track = page.getByTestId('tap-surface')
  await expect(page.getByTestId('tap-prompt')).toBeVisible()
  // Hold the clock while tapping: otherwise a slow machine's taps take long enough for the cars to earn more.
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000)
  // Nothing is offered until it is within reach.
  await expect(page.getByTestId('upgrade-motor')).toBeHidden()
  await expect(page.getByTestId('next-track')).toBeHidden()

  for (let taps = 0; taps < 15; taps++)
    await track.click()
  await expect(page.getByTestId('coins')).not.toHaveAccessibleName('0 coins')
  await page.getByTestId('upgrade-motor').click()
  await expect(page.getByTestId('upgrade-motor')).toHaveAccessibleName(/Motors, level 1/)

  // The car earns by itself too: its first lap is 8 seconds.
  await page.clock.fastForward(9000)
  await expect(page.getByTestId('upgrade-car')).toBeHidden()

  await page.reload()
  await expect(page.getByTestId('upgrade-motor')).toHaveAccessibleName(/Motors, level 1/)
})
