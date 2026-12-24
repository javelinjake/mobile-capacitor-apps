import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { bringHome, openGame, setOff, upTo } from './player'

/** What a machine can catch: names, roles, labels and contrast. Herding itself needs sight, and the game says so. */
async function expectNoProblems(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

test('every screen passes the accessibility check @a11y', async ({ page }) => {
  await openGame(page, upTo(12, 172))
  for (const place of ['/', '/fields', '/kennel', '/no-ads?from=settings', '/settings', '/trial']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    await expectNoProblems(page, place)
  }
  await page.getByRole('button', { name: 'Play against mates' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectNoProblems(page, 'joining a table')
})

test('a field passes the accessibility check at every stage @a11y', async ({ page }) => {
  await openGame(page)
  await page.goto('/field/1')
  await expectNoProblems(page, 'before anybody runs')
  await openGame(page, upTo(12, 172))
  await page.goto('/field/12')
  await expectNoProblems(page, 'before it starts')
  await setOff(page)
  await bringHome(page, { out: 3, seconds: 106 })
  await expect(page.getByRole('button', { name: 'That’ll do' })).toBeVisible()
  await expectNoProblems(page, 'nearly dusk')
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible()
  await expectNoProblems(page, 'paused')
  await page.getByRole('button', { name: 'Carry on' }).click()
  await page.getByRole('button', { name: 'That’ll do' }).click()
  await expect(page.getByRole('heading', { name: 'Nearly all home' })).toBeVisible()
  await expectNoProblems(page, 'three left out')
  await page.getByRole('button', { name: 'Again' }).click()
  await setOff(page)
  await bringHome(page, { out: 0, seconds: 40 })
  await expect(page.getByRole('heading', { name: 'All home' })).toBeVisible()
  await expectNoProblems(page, 'all home')
})

test('the card about keeping your distance shows once, and passes', async ({ page }) => {
  await openGame(page, { ...upTo(2, 60), seen: { howToRun: true, distance: false } })
  await page.goto('/field/1')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await page.keyboard.down('ArrowUp')
  const card = page.getByRole('dialog', { name: 'Keep your distance' })
  await expect(card).toBeVisible({ timeout: 10_000 })
  await page.keyboard.up('ArrowUp')
  await expectNoProblems(page, 'keep your distance')
  await card.getByRole('button', { name: 'Got it' }).click()
  await expect(card).toBeHidden()
})

test('nothing is too small to press', async ({ page }) => {
  await openGame(page, upTo(12, 172))
  for (const place of ['/', '/fields', '/kennel', '/settings', '/trial', '/field/12']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    for (const button of await page.getByRole('button').all()) {
      const box = (await button.boundingBox())!
      expect(Math.min(box.width, box.height), `${place}: ${(await button.textContent()) ?? ''}`).toBeGreaterThanOrEqual(44)
    }
  }
})
