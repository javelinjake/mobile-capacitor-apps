import { advanceClock, expect, foundClub, HOUR, test } from './helpers'

const coinsIn = async (label: string | null) => Number((label ?? '').match(/\+([\d,]+)|([\d,]+) coins/)?.slice(1).find(Boolean)?.replace(/,/g, '') ?? Number.NaN)

test.describe('Rewarded ads @game', () => {
  test('are only ever a button to press, offered after the first league match, and pay what they say', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    // A brand-new club is offered no ads at all.
    await expect(page.getByRole('button', { name: /watch an ad/ })).toHaveCount(0)

    await advanceClock(page, 5 * HOUR)
    await page.goto('/club')
    const away = page.getByRole('region', { name: 'While you were away' })
    await away.getByRole('button', { name: /^Collect / }).click()

    // Collected: doubling it is offered, for an ad the player chooses to watch.
    const double = away.getByRole('button', { name: /^▶ Double it: \+[\d,]+\s*Watch an ad/ })
    await expect(double).toBeVisible()
    const wallet = page.getByRole('link', { name: /^Wallet:/ })
    const before = await coinsIn(await wallet.getAttribute('aria-label'))
    const extra = await coinsIn(await double.textContent())
    await double.click()
    // The playtest build plays a stand-in, then pays.
    await expect(page.getByRole('dialog', { name: 'Pretend ad' })).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Pretend ad' })).toBeHidden({ timeout: 10_000 })
    await expect.poll(async () => coinsIn(await wallet.getAttribute('aria-label'))).toBe(before + extra)
    // Once per collection.
    await expect(away.getByRole('button', { name: /watch an ad/i })).toHaveCount(0)
  })
})
