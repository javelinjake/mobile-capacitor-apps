import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { makeSomethingWanted, openGame, openStall, packUp, readyCustomer } from './player'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to play it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  // Something half faded in has half its contrast, so whatever is moving is let finish first.
  await page.evaluate(() => Promise.all(document.getAnimations().filter(({ effect }) => effect?.getTiming().iterations === 1).map(({ finished }) => finished.catch(() => undefined))))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

/** Every button that can be seen is big enough for a thumb. */
async function expectNothingTooSmall(page: Page, where: string) {
  for (const button of await page.getByRole('button').all()) {
    const box = await button.boundingBox()
    if (box)
      expect(Math.min(box.width, box.height), `${where}: ${await button.textContent()}`).toBeGreaterThanOrEqual(44)
  }
}

test('every screen passes the accessibility check @a11y', async ({ page }) => {
  await openGame(page, { day: 9, pot: 120, jobsDone: 3, found: ['tea-0', 'tea-1', 'time-3'], soldTo: { pat: 2, jas: 1 }, soldOf: { 'time-3': 1 }, best: { 'time-3': { price: 37, who: 'pat' } } })
  for (const place of ['/', '/hall', '/notebook', '/found', '/sundays', '/unlock?from=hall', '/settings']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
    await expectNothingTooSmall(page, place)
  }
})

test('a day passes the accessibility check at every stage @a11y', async ({ page }) => {
  await openStall(page, { pot: 20 })
  await expectNoProblems(page, 'an empty stall')
  await makeSomethingWanted(page)
  await expectNoProblems(page, 'somebody to serve')
  await expectNothingTooSmall(page, 'the stall')
  await readyCustomer(page).click()
  await expectNoProblems(page, 'haggling')
  await page.getByRole('button', { name: /^Take / }).click()
  await expectNoProblems(page, 'sold')
  await page.getByRole('button', { name: 'Back to the stall' }).click()
  await packUp(page)
  await expect(page.getByRole('heading', { name: 'Day 1, packed up' })).toBeVisible()
  await expectNoProblems(page, 'packed up')
  await expectNothingTooSmall(page, 'packed up')
})
