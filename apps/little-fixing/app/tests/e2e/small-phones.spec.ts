import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { checksum } from '@ld/offline'
import { expect, test } from '@playwright/test'
import { player } from './game'

for (const [way, width, height] of [['upright', 320, 568], ['sideways', 667, 375]] as const) {
  test(`${way} on the smallest phone, all of "Loose or snug?" is in sight at once`, async ({ page }) => {
    // 1. Set up: the sixth day, at the printer in the garage, with a job whose fit is not settled yet
    await page.setViewportSize({ width, height })
    await keep(page, 'day-six.json')
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()
    await player(page).pressA('Use the printer')

    // 2. Do one thing: go to the bench
    await page.getByRole('button', { name: 'To the bench' }).click()

    // 3. Check: every gap and the test ring can be seen, with nothing under the soft edge at the bottom
    const ring = page.getByRole('button', { name: 'Test ring' })
    await expect(ring).toBeInViewport({ ratio: 1 })
    for (const gap of await page.getByRole('group', { name: 'How much room to leave' }).locator('label').all())
      await expect(gap).toBeInViewport({ ratio: 1 })
    expect(await ring.evaluate((button) => {
      const box = button.closest('.lf-more')!
      const soft = Number(/([\d.]+)px\)/.exec(getComputedStyle(box).maskImage)![1])
      return box.getBoundingClientRect().bottom - soft - button.getBoundingClientRect().bottom
    })).toBeGreaterThanOrEqual(0)
  })
}

for (const words of ['normal', 'large'] as const) {
  test(`on the smallest phone in ${words} words, no name on the map is on top of another`, async ({ page }) => {
    // 1. Set up: a December morning, with the tram running, the sandbank open and most places mended
    await page.setViewportSize({ width: 320, height: 568 })
    await page.addInitScript(words => localStorage.setItem('lf-prefs', JSON.stringify({ words })), words)
    await keep(page, 'day-six.json', { day: 52, rewards: ['harbour'], open: ['home', 'street', 'harbour', 'allotments', 'station', 'works', 'pier', 'observatory', 'lighthouse'] })
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()

    // 2. Do one thing: open the map
    await page.getByRole('button', { name: /^B(?::|$)/ }).click()
    await page.getByRole('radio', { name: 'Map' }).check({ force: true })

    // 3. Check: all ten names are there, the sandbank with them, and none covers any of another
    const names = page.getByRole('list', { name: 'The village' }).getByRole('listitem')
    await expect(names).toHaveCount(10)
    await expect(names.last()).toContainText('and the sandbank')
    expect(await names.evaluateAll((all) => {
      const boxes = all.map(one => ({ name: one.textContent, box: one.getBoundingClientRect() }))
      return boxes.flatMap(({ name, box }, index) => boxes.slice(index + 1)
        .filter(({ box: other }) => box.left < other.right && other.left < box.right && box.top < other.bottom && other.top < box.bottom)
        .map(other => `${name} and ${other.name}`))
    })).toEqual([])
  })
}

test('on the smallest phone in large words, all three buttons under the notebook are in sight', async ({ page }) => {
  // 1. Set up: somebody who has been to the beach and has a drawing, so there are Finds and Drawings beside Close
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => localStorage.setItem('lf-prefs', JSON.stringify({ words: 'large' })))
  await keep(page, 'day-six.json', { designs: ['toast-rack'], beach: { day: 5, taken: [], bits: 0 } })
  await page.goto('/')
  await page.getByRole('button', { name: /^Carry on/ }).click()

  // 2. Do one thing: open the notebook
  await page.getByRole('button', { name: /^B(?::|$)/ }).click()

  // 3. Check: each of them is all there, with nothing off the side of the page
  for (const name of ['Finds', 'Drawings', 'Close'])
    await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
  const close = (await page.getByRole('button', { name: 'Close', exact: true }).boundingBox())!
  expect(close.x + close.width).toBeLessThanOrEqual(320 - 8 - 14)
})

/** Leaves a village where the app keeps its own, as if you had been playing on this phone already. */
async function keep(page: Page, file: string, patch: object = {}) {
  const kept = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as { save: object }
  const payload = { ...kept, save: { ...kept.save, ...patch } }
  const record = JSON.stringify({ v: 1, seq: 1, sum: checksum(JSON.stringify(payload)), payload })
  await page.addInitScript(kept => localStorage.setItem('CapacitorStorage.lf:village.a', kept), record)
}
