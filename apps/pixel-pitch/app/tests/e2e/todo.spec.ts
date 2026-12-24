import { advanceClock, expect, finishFirstSteps, foundClub, HOUR, test, todoList } from './helpers'

// The club screen's To do list, back after a gap: what can be done now, one tap each, nothing also in Coming up, and a
// row gone once it is done.

test.describe('To do @game', () => {
  test('lists what is ready after a gap, opens each in one tap, and drops what is done', async ({ page }) => {
    await foundClub(page)
    await finishFirstSteps(page)
    await advanceClock(page, 5 * HOUR)
    await page.goto('/club')

    const todo = await todoList(page)
    const coming = page.getByRole('region', { name: 'Coming up' })
    await expect(todo.getByRole('link', { name: /^\d+ packs? to open/ })).toBeVisible()
    await expect(todo.getByRole('link', { name: /^\d+ arcade plays/ })).toBeVisible()
    // Coming up holds only countdowns: nothing in it says it can be done now.
    await expect(coming.getByText(/^(Now|Full)$/)).toHaveCount(0)

    // One tap to the arcade, and back to the same place.
    await todo.getByRole('link', { name: /arcade plays/ }).click()
    await expect(page).toHaveURL(/\/arcade$/)
    await page.goBack()
    await expect(todo.getByRole('link', { name: /arcade plays/ })).toBeInViewport()

    // Every pack opened: the row goes.
    await todo.getByRole('link', { name: /packs? to open/ }).click()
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
    await expect((await todoList(page)).getByRole('link', { name: /packs? to open/ })).toHaveCount(0)
  })
})
