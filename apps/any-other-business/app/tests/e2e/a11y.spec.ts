import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { changeSave, changeTerm, dragCard, finishMeeting, LEVEL, openMeeting, settled } from './player'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to play it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  // A page caught half way through fading in reads as poor contrast.
  await settled(page)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

// Every screen that can be opened by its address, with a little of everything on it.
test('every screen passes the accessibility check @a11y', async ({ page }) => {
  await openMeeting(page)
  await changeSave(page, { endings: ['ducks-majority', 'residents-empty'], regularsMet: ['gerald', 'rook', 'dot'] })
  for (const place of ['/', '/endings', '/regulars', '/regulars/rook', '/ballot', '/settings']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
  }
})

// One address, five faces: each part of a term is checked.
test('a term passes the accessibility check at every stage @a11y', async ({ page }) => {
  await openMeeting(page)
  await expectNoProblems(page, 'a motion')

  await dragCard(page, 150)
  await expectNoProblems(page, 'a card being dragged')
  await page.mouse.up()

  await changeTerm(page, { count: 12, meters: LEVEL })
  await finishMeeting(page)
  await expectNoProblems(page, 'the minutes')

  await page.getByRole('button', { name: 'See what The Echo made of it' }).click()
  await expect(page.getByText('Dabbling Echo')).toBeVisible()
  await expectNoProblems(page, 'The Echo')

  await changeTerm(page, { ending: 'ducks-majority', endingIsNew: true })
  await expect(page.getByRole('heading', { name: 'The ducks have a majority' })).toBeVisible()
  await expectNoProblems(page, 'a dismissal')
})
