import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, kickOff, openGame, readSave, setPace } from './player'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to play it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

const RESULT = { won: 1, townsLit: 4, blackouts: 2, steady: 58, cost: 1.14, carbon: 6100 }

for (const colours of ['classic', 'colour-safe'] as const) {
  test(`every screen passes the accessibility check in the ${colours} colours @a11y`, async ({ page }) => {
    await openGame(page)
    const { settings } = await readSave(page)
    await openGame(page, {
      unlocked: true,
      settings: { ...settings, colourSafe: colours === 'colour-safe' },
      dailies: { [CHRISTMAS_EVE]: RESULT },
      latest: { date: CHRISTMAS_EVE, hertz: [50, 49.2, 48.7, 50.3], townsLost: [4, 5] },
      days: { tuesday: { tries: 2, best: { ...RESULT, won: 3 }, leastCarbon: 5000 } },
    })
    for (const place of ['/', '/day/cup-final', '/today', '/unlock', '/settings']) {
      await page.goto(place)
      await expect(page.getByRole('heading').first()).toBeVisible()
      await expectNoProblems(page, place)
    }
  })

  test(`a day passes the accessibility check at every stage in the ${colours} colours @a11y`, async ({ page }) => {
    await openGame(page)
    const { settings } = await readSave(page)
    await openGame(page, { settings: { ...settings, colourSafe: colours === 'colour-safe' } })
    await page.goto('/day/cup-final/play')
    await expectNoProblems(page, 'before it starts')
    await page.getByRole('button', { name: 'Kick off' }).click()
    await expectNoProblems(page, 'all calm')
    await page.keyboard.down(' ')
    await setPace(page, 12)
    await expect(page.getByText(/(?:is|are) dark$/)).toBeVisible({ timeout: 20_000 })
    await page.getByRole('button', { name: 'Pause' }).click()
    await expectNoProblems(page, 'in the dark, and paused')
    await page.getByRole('button', { name: 'Your power' }).click()
    await expectNoProblems(page, 'your power')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Carry on' }).click()
    await expect(page.getByRole('heading', { name: 'Your evening' })).toBeVisible({ timeout: 20_000 })
    await expectNoProblems(page, 'the report')
  })
}

test('nothing is too small to press', async ({ page }) => {
  await openGame(page)
  await kickOff(page, /Cup final/)
  for (const button of await page.getByRole('button').all()) {
    const box = (await button.boundingBox())!
    expect(Math.min(box.width, box.height), (await button.textContent()) ?? '').toBeGreaterThanOrEqual(44)
  }
})
