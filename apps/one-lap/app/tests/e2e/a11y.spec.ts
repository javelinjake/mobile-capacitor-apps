import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { driveLap, openApp, TODAY, writtenLap } from './driver'

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to try it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect.soft(violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 3).map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`), where).toEqual([])
}

const PLACES = ['/', '/table', '/week', '/groups', '/past', '/garage', '/season', '/settings', '/privacy', '/share', '/levels', '/lap/kofi', '/join/work-K7MQ2P', '/drive/2026-12-01', '/drive/village-1']

/** The page has settled: its heading is up, and nothing is still on its way. */
async function visit(page: Page, place: string) {
  await page.goto(place)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText('Coming', { exact: true })).toBeHidden()
}

test('every screen passes the accessibility check @a11y', async ({ page }) => {
  // Seventeen of them, one after another.
  test.setTimeout(60_000)
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, writtenLap(TODAY))
  await expectNoProblems(page, 'the result')
  for (const place of PLACES) {
    await visit(page, place)
    await expectNoProblems(page, place)
  }
})

test('driving passes it too, from the lesson to the pause @a11y', async ({ page }) => {
  await openApp(page, { isTaught: false, path: `/drive/${TODAY}` })
  await expect(page.getByRole('button', { name: 'Got it' })).toBeVisible()
  await expectNoProblems(page, 'how to steer')
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByText('Press a side to go')).toBeVisible()
  await expectNoProblems(page, 'on the line')
  await page.keyboard.press('Space')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible()
  await expectNoProblems(page, 'paused')
})

test('nothing is too small to press, or wider than the smallest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, writtenLap(TODAY))
  for (const place of ['', ...PLACES]) {
    if (place)
      await visit(page, place)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), place).toBeLessThanOrEqual(320)
    for (const button of [...await page.getByRole('button').all(), ...await page.getByRole('link').all()]) {
      const box = await button.boundingBox()
      if (box)
        expect(Math.min(box.width, box.height), `${place} ${await button.textContent()}`).toBeGreaterThanOrEqual(43.9)
    }
  }
})
