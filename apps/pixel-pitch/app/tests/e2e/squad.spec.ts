import { expect, foundClub, test } from './helpers'

test.describe('Copies and merging @game', () => {
  test('a squad from before copies stacked is folded, and merging spare copies says what changed', async ({ page }) => {
    await foundClub(page)
    // Two more cards of a starter, put straight into the mock save the way the old rules kept duplicates.
    await page.evaluate(() => {
      // The mock keeps its save in sessionStorage, or localStorage in a playtest build.
      const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(name => name.startsWith('pp-mock-club:')))!
      const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-club:'))!
      const save = JSON.parse(store.getItem(key)!) as { cards: Array<{ id: string, playerId: string, stars: number, trained: number }>, nextCardId: number }
      const copied = save.cards[0]
      for (let copy = 0; copy < 2; copy++)
        save.cards.push({ id: String(save.nextCardId++), playerId: copied.playerId, stars: 1, trained: copy })
      store.setItem(key, JSON.stringify(save))
    })
    // Said at the top of Packs and of the players list, with no filter needed to find them.
    await page.goto('/packs')
    await expect(page.getByRole('link', { name: /1 player ready to merge/ })).toBeVisible()
    await page.goto('/squad?view=players')
    await page.getByRole('region', { name: 'Ready to merge' }).getByRole('button', { name: 'Show' }).click()
    // One row for the player, ready to merge, and the bench counts no duplicates.
    const rows = page.getByRole('region', { name: 'Squad' }).getByRole('button')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('Ready to merge')
    await rows.first().click()
    await page.getByRole('button', { name: /^Merge into ★★/ }).click()

    const pop = page.getByRole('dialog', { name: 'Merged' })
    await expect(pop).toBeVisible()
    const changes = pop.getByRole('list', { name: 'What changed' })
    await expect(changes.getByText('★★', { exact: true })).toBeVisible()
    await expect(changes.getByText('+6', { exact: true })).toBeVisible()
    // The best training of the folded cards (one had +1) is kept.
    await expect(changes.getByRole('listitem').filter({ hasText: 'Training' })).toContainText('+1')
    await expect(changes.getByRole('listitem').filter({ hasText: 'Spare copies' })).toContainText('2')
    await page.screenshot({ path: 'test-results/merged-pop.png' })
    await pop.getByRole('button', { name: 'Nice' }).click()
    await expect(pop).toBeHidden()
  })

  test('bulk selling picks bench players under a rating, never a starter, and asks first', async ({ page }) => {
    await foundClub(page)
    await page.goto('/squad?view=players')
    await page.getByRole('button', { name: 'Select players to sell' }).click()
    await page.getByRole('button', { name: 'Under 80' }).click()
    // A new club has only its five starters, so there is nobody on the bench to pick.
    await expect(page.getByRole('status')).toHaveText('No bench player under 80.')
    await expect(page.getByRole('button', { name: 'Tick players to sell' })).toBeDisabled()
    await expect(page.getByRole('region', { name: 'Bench' })).toContainText('0 / 60')
  })
})

test.describe('The line-up @game', () => {
  test('says whether the line-up is good above the pitch, and why on a tap', async ({ page }) => {
    await foundClub(page)
    await page.goto('/squad')
    const match = page.getByRole('region', { name: 'Next match' })
    await expect(match.getByText(/^Win \d+% · Draw \d+% · Loss \d+%$/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Pitch' })).toBeInViewport()
    await expect(page.getByRole('region', { name: 'Chemistry' })).toHaveCount(0)
    await match.getByRole('button', { name: /^Why this score/ }).click()
    const why = page.getByRole('dialog', { name: /^Why \d+$/ })
    await expect(why.getByRole('region', { name: 'Chemistry' })).toBeVisible()
    await expect(why.getByRole('region', { name: 'Line-up strength' })).toBeVisible()
    await why.getByRole('button', { name: 'Close' }).click()
    await expect(why).toHaveCount(0)
  })
})
