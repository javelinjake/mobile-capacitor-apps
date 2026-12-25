import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { changeSave, CHRISTMAS_EVE, openGame, playStop, readSave } from './player'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to play it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

test.setTimeout(60_000)

const PARTS = { jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 }
const TIMES = { three: { recent: [3410, null, 2187], best: 2187, bestParts: PARTS, goes: 3, lost: 1 }, one: { recent: [], goes: 0, lost: 0 } }
const PLAYED = { [CHRISTMAS_EVE]: { made: 1, hands: 'three' as const, parts: PARTS } }
const LOST = { [CHRISTMAS_EVE]: { made: 1, hands: 'three' as const, lost: { at: 1900, during: 'nutOn' as const, early: 90, would: 2106, clicksLeft: 2 } } }
const MATES = { [CHRISTMAS_EVE]: [{ name: 'Priya', hands: 'three' as const, time: 2231 }, { name: 'Tom', hands: 'one' as const }] }
const STOP = `/daily/${CHRISTMAS_EVE}`

test('every screen passes the accessibility check @a11y', async ({ page }) => {
  await openGame(page, { hasLearned: false })
  await expectNoProblems(page, 'a new game')
  await page.goto('/more?from=times')
  await expect(page.getByRole('button', { name: '£1.99, once' })).toBeVisible()
  await expectNoProblems(page, 'buying')
  await changeSave(page, { hasLearned: true, unlocked: true, times: TIMES, dailies: PLAYED, mates: MATES })
  for (const place of ['/', '/how', '/times', '/settings', '/past', `${STOP}/table`, `${STOP}/result`]) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
  }
  await changeSave(page, { dailies: LOST })
  await expect(page.getByRole('heading', { name: 'That’s your wheel' })).toBeVisible()
  await expectNoProblems(page, 'a lost wheel')
})

test('a stop passes the accessibility check while it is going, whichever way it is played @a11y', async ({ page }) => {
  await openGame(page)
  const { settings } = await readSave(page)
  for (const choice of [{}, { bigTargets: true, leftHanded: true }, { oneFinger: true, lessMovement: true }]) {
    await changeSave(page, { settings: { ...settings, ...choice } })
    await page.goto('/slow')
    await playStop(page, { until: 'New tyre on', isTapping: 'oneFinger' in choice })
    await expectNoProblems(page, `playing with ${JSON.stringify(choice)}`)
  }
})

test('nothing is too small to press', async ({ page }) => {
  await openGame(page, { unlocked: true, times: TIMES, dailies: PLAYED, mates: MATES })
  for (const place of ['/', '/how', '/practice', '/times', '/settings', '/past', '/more?from=times', `${STOP}/table`, `${STOP}/result`]) {
    await page.goto(place)
    await expect(page.getByRole('button').first()).toBeVisible()
    for (const button of await page.getByRole('button').all()) {
      const box = await button.boundingBox()
      if (box)
        expect(Math.min(box.width, box.height), `${(await button.textContent()) ?? ''} on ${place}`).toBeGreaterThanOrEqual(44)
    }
  }
})
