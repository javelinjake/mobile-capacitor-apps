import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { chair, CHRISTMAS_EVE, openGame, openToday, seat, standing } from './player'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to play it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

const RESULT = { seconds: 252, keithMoves: 6, hints: 0, line: { by: 'nan' as const, says: 'I’ll sit between them.' } }

// Every screen that can be opened by its address, with a little of everything on it.
test('every screen passes the accessibility check @a11y', async ({ page }) => {
  await openGame(page, {
    skippedIntro: true,
    reminderOffered: true,
    solved: { 'hall-01': RESULT },
    met: ['keith', 'jean', 'nan', 'priya', 'tom'],
    feuds: { keith: 4 },
  })
  for (const place of ['/', '/wedding/hall-01/done', '/archive', '/archive/hotel', '/family', '/family/jean', '/no-ads', '/settings']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
  }
})

// The table changes the most as you play, so it is checked in each of its moods.
test('the table passes the accessibility check at every stage @a11y', async ({ page }) => {
  await openToday(page)
  await expectNoProblems(page, 'an empty table')

  await seat(page, 'keith', 4)
  await seat(page, 'jean', 5)
  await expectNoProblems(page, 'with a clash')

  await standing(page, 'nan').click()
  await expectNoProblems(page, 'with somebody picked up')
  await page.keyboard.press('Escape')

  await chair(page, 2).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectNoProblems(page, 'with the pencil out')
  await page.getByRole('button', { name: 'Done' }).click()

  await page.goto(`/wedding/${CHRISTMAS_EVE}`)
  await page.getByRole('button', { name: 'Ask Nan for a hint' }).click()
  await expectNoProblems(page, 'with a hint showing')
})
