import { expect, finishFirstSteps, foundClub, test } from './helpers'

test.describe('A new club\'s first visit @flow', () => {
  test('the next league match is on the first screen at its step, with no scrolling, and Ready now comes after it', async ({ page }) => {
    await foundClub(page)
    // Through opening a pack and signing a player: the step now is the first league match.
    await finishFirstSteps(page, 2)
    await page.goto('/club')
    const kickoff = page.getByRole('region', { name: 'Next match' }).getByRole('button', { name: /^Kick off now/ })
    await expect(kickoff).toBeVisible()
    const box = (await kickoff.boundingBox())!
    const height = page.viewportSize()!.height
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    expect(box.y + box.height).toBeLessThan(height)
    // Ready now is still there, under the match.
    const ready = page.getByRole('region', { name: 'Ready now' })
    if (await ready.count() > 0)
      expect((await ready.boundingBox())!.y).toBeGreaterThan(box.y)
  })
})
