import { advanceClock, expect, foundClub, HOUR, test } from './helpers'

test.describe('The login streak @game', () => {
  test('the hub shows what is waiting to be claimed', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    // A new club's first streak day is claimed right on the Club screen; its free pack is on the Packs tile.
    const streak = page.getByRole('region', { name: 'Login streak' })
    await expect(streak.getByRole('button', { name: /^Claim day 1/ })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'More to do' }).getByRole('button', { name: /Daily pack/ })).toBeVisible()
    await streak.getByRole('button', { name: /^Claim day 1/ }).click()
    // Claimed, it leaves the Club screen; what comes next is in Coming up.
    await expect(page.getByRole('region', { name: 'Login streak' })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Coming up' }).getByText('Streak day 2')).toBeVisible()
  })

  test('a missed day breaks the streak, which can be kept for gems within two days, or started again', async ({ page }) => {
    await foundClub(page)
    await page.goto('/goals')
    await page.getByRole('button', { name: /^Claim day 1/ }).click()
    await expect(page.getByLabel('Day 1, claimed')).toBeVisible()
    // Two days later: one day was missed.
    await advanceClock(page, 2 * 24 * HOUR)
    await page.goto('/goals')
    const streak = page.getByRole('region', { name: 'Login streak' })
    await expect(streak.getByText('1-day streak at risk')).toBeVisible()
    await expect(streak.getByRole('button', { name: /^Start again: claim day 1/ })).toBeEnabled()
    await streak.getByRole('button', { name: /^Keep my 1-day streak · \d+ gems$/ }).click()
    // Gems are asked about first, with what is left after; Cancel spends nothing.
    const ask = page.getByRole('dialog', { name: /^Spend \d+ gems on keeping your 1-day streak\?$/ })
    await ask.getByRole('button', { name: 'Cancel' }).click()
    await expect(streak.getByText('1-day streak at risk')).toBeVisible()
    await streak.getByRole('button', { name: /^Keep my 1-day streak · \d+ gems$/ }).click()
    await ask.getByRole('button', { name: /^Spend \d+ gems$/ }).click()
    await expect(streak.getByRole('button', { name: /^Claim day 2/ })).toBeEnabled()
  })
})
