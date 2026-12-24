import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { finishMatch, openGame, readSave, skipToTheLastDart, startRun, throwDart } from './player'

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
  await openGame(page)
  const { cabinet } = await readSave(page)
  await openGame(page, { cabinet: { ...cabinet, mats: ['seven', 'dog', 'even', 'heavy'], landlords: ['norm'], darts: ['brass', 'union'] } })
  for (const place of ['/', '/first', '/tonight', '/cabinet', '/mats', '/unlock', '/settings']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
    await expectNothingTooSmall(page, place)
  }
})

test('a run passes the accessibility check at every stage @a11y', async ({ page }) => {
  await startRun(page)
  await expectNoProblems(page, 'before the first dart')
  await throwDart(page)
  await expectNoProblems(page, 'a dart in')
  await expectNothingTooSmall(page, 'a match')
  await page.getByRole('button', { name: 'Pause' }).click()
  await expectNoProblems(page, 'paused')
  await page.getByRole('button', { name: 'Carry on' }).click()

  for (const match of [1, 2]) {
    await skipToTheLastDart(page)
    await finishMatch(page)
    await expect(page.getByRole('heading', { name: /^Won with/ })).toBeVisible()
    await expectNoProblems(page, `match ${match} won`)
    await page.getByRole('main').getByRole('listitem').first().getByRole('button').click()
    if (match === 1) {
      await expect(page.getByRole('list', { name: 'Your mats' })).toBeVisible()
      await expectNoProblems(page, 'a match with a mat')
    }
  }
  await expect(page.getByRole('button', { name: 'Step up to the oche' })).toBeVisible()
  await expectNoProblems(page, 'a landlord')
  await page.getByRole('button', { name: 'Step up to the oche' }).click()
  // As far from the numbers that score as it goes, so that nobody wins.
  for (let i = 0; i < 27; i++)
    await page.keyboard.press('ArrowDown')
  await finishMatch(page)
  await expect(page.getByRole('heading', { name: 'Barred for the night' })).toBeVisible()
  await expectNoProblems(page, 'the end')
})
