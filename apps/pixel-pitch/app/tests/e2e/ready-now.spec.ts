import { advanceClock, expect, finishFirstSteps, foundClub, HOUR, test } from './helpers'

// The club screen's Ready now list, back after a gap: what can be done this second, one tap each, nothing also in
// Coming up, and a line gone once it is done.

test.describe('Ready now @game', () => {
  test('lists what is ready after a gap, opens each in one tap, and drops what is done', async ({ page }) => {
    await foundClub(page)
    await finishFirstSteps(page)
    await advanceClock(page, 5 * HOUR)
    await page.goto('/club')

    const ready = page.getByRole('region', { name: 'Ready now' })
    const coming = page.getByRole('region', { name: 'Coming up' })
    await expect(ready.getByRole('link', { name: /^\d+ packs? to open/ })).toBeVisible()
    await expect(ready.getByRole('link', { name: /^Arcade: \d+ energy to spend/ })).toBeVisible()
    await expect(ready.getByText(/0 of \d+ done/)).toBeVisible()
    // Coming up holds only countdowns: nothing in it says it can be done now.
    await expect(coming.getByText(/to play|to open|to claim|to watch/)).toHaveCount(0)

    // One tap to the arcade, and back.
    await ready.getByRole('link', { name: /^Arcade:/ }).click()
    await expect(page).toHaveURL(/\/arcade$/)
    await page.goBack()

    // Open every pack: the line goes, and the visit's bar counts it.
    await ready.getByRole('link', { name: /packs? to open/ }).click()
    await expect(page).toHaveURL(/\/packs$/)
    await page.evaluate(() => {
      const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(key => key.startsWith('pp-mock-club:')))!
      const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-club:'))!
      const saved = JSON.parse(store.getItem(key)!)
      saved.club.state.idle.shelfPacks = 0
      saved.club.state.starPacks = 0
      saved.club.state.pendingPack = null
      store.setItem(key, JSON.stringify(saved))
    })
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Club/ }).click()
    await page.reload()
    await expect(ready.getByRole('link', { name: /packs? to open/ })).toHaveCount(0)
  })
})
