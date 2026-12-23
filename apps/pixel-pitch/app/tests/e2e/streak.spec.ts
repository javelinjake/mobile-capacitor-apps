import { advanceClock, expect, foundClub, HOUR, test } from './helpers'

test.describe('The login streak @game', () => {
  test('the hub shows what is waiting to be claimed', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    // A new club's first streak day is claimed right on the Club screen; its free pack is on the Packs tile.
    const todo = page.getByRole('region', { name: 'To do' })
    const claim = todo.getByRole('button', { name: 'Claim: Login streak' })
    await expect(claim).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'More to do' }).getByRole('button', { name: /Daily pack/ })).toBeVisible()
    // The seven days are behind the row.
    await todo.getByRole('button', { name: /^Login streak/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Login streak' })
    await expect(sheet.getByLabel('Day 1, ready')).toBeVisible()
    await sheet.getByRole('button', { name: 'Close' }).click()
    await claim.click()
    // Claimed, the row says what it paid, then goes; what comes next is in Coming up.
    await expect(todo.getByText('Claimed: 500 coins')).toBeVisible()
    await expect(todo.getByText('Login streak')).toHaveCount(0)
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
