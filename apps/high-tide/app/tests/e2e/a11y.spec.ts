import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, drag, letTheTideIn, ONE_WALL, openEverything, openGame, waitForTheEnd } from './player'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to play it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

test.setTimeout(60_000)

test('every screen passes the accessibility check @a11y', async ({ page }) => {
  await openGame(page)
  await expectNoProblems(page, 'a new game')
  await page.goto('/beaches')
  await expectNoProblems(page, 'beaches with most of them shut')
  await page.goto('/more?from=beaches')
  await expect(page.getByRole('button', { name: 'Buy it for £3.99' })).toBeVisible()
  await expectNoProblems(page, 'buying')
  await openEverything(page)
  await page.goto(`/result?${new URLSearchParams({ date: CHRISTMAS_EVE, name: 'Priya', digging: '' })}`)
  for (const place of ['/', '/beaches', '/today', '/today/past', '/settings', '/beach/first-paddle/clip']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
  }
})

test('a beach passes the accessibility check at every stage, by day and by night @a11y', async ({ page }) => {
  await openGame(page)
  await openEverything(page)
  for (const beach of ['first-paddle', 'moonrise']) {
    await page.goto(`/beach/${beach}`)
    await expect(page.getByRole('button', { name: 'Let the tide in' })).toBeVisible()
    await expectNoProblems(page, `${beach}, before digging`)
  }
  await page.goto('/beach/first-paddle')
  await drag(page, ONE_WALL)
  await expectNoProblems(page, 'dug')
  await letTheTideIn(page)
  await expect(page.getByRole('heading', { name: 'Wave 1 of 4' })).toBeVisible()
  await page.getByRole('button', { name: 'Pause' }).click()
  await expectNoProblems(page, 'paused')
  await page.getByRole('button', { name: 'Carry on' }).click()
  await waitForTheEnd(page, 'Still standing')
  await expectNoProblems(page, 'won')
})

test('nothing is too small to press', async ({ page }) => {
  await openGame(page)
  await openEverything(page)
  for (const place of ['/', '/beaches', '/beach/first-paddle', '/today', '/settings', '/more?from=beaches']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    for (const button of await page.getByRole('button').all()) {
      const box = await button.boundingBox()
      if (box)
        expect(Math.min(box.width, box.height), `${(await button.textContent()) ?? ''} on ${place}`).toBeGreaterThanOrEqual(44)
    }
  }
})
