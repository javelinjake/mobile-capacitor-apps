import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { checksum } from '@ld/offline'
import { expect, test } from '@playwright/test'
import { player } from './game'

/** The villages the Playtest page skips to, one a line. */
const MOMENTS = readFileSync(new URL('../../src/features/playtest/villages.txt', import.meta.url), 'utf8').trim().split('\n').map(line => JSON.parse(line) as { id: string, save: object })

test('on the smallest phone in large words, “Which way up?” has every button in sight', async ({ page }) => {
  // 1. Set up: at the printer, with a job measured
  await carryOn(page, 'which-way-up')
  await player(page).pressA()

  // 2. Do one thing: go to the bench, and hear Mr Cole out
  await page.getByRole('button', { name: 'To the bench' }).click()
  await player(page).listen()

  // 3. Check: every button on it is whole, and nothing has to be scrolled
  await allInSight(page)
})

test('on the smallest phone in large words, everybody who has asked for a firework has a face on the page', async ({ page }) => {
  // 1. Set up: at the rack on the quay
  await carryOn(page, 'bonfire-night')

  // 2. Do one thing: press A, and hear Noor out
  await player(page).pressA()
  await player(page).listen()

  // 3. Check: room in the picture for five faces over ten tubes, and every button under it is whole
  await expect(page.getByRole('button', { name: /who is waiting to see/ })).toHaveCount(5)
  // Painted, so it is the picture that is measured: a bubble and a head, over two rows of tubes, is 110 of its own pixels.
  expect(await page.getByRole('dialog').locator('canvas').evaluate(picture => (picture as HTMLCanvasElement).height)).toBeGreaterThanOrEqual(110)
  await allInSight(page)
})

test('on the smallest phone in large words, what is under your arm is all in sight, and so is the way to put it back', async ({ page }) => {
  // 1. Set up: somebody carrying a present, with the notebook open
  await carryOn(page, 'a-present')
  await page.getByRole('button', { name: /^B(?::|$)/ }).click()

  // 2. Do one thing: turn to the drawings
  await page.getByRole('button', { name: 'Drawings', exact: true }).click()

  // 3. Check: its box is on the page from side to side, and "Put it back" is whole
  const arm = page.getByRole('region', { name: 'Under your arm' })
  await expect(arm).toBeInViewport({ ratio: 1 })
  await expect(arm.getByRole('button', { name: 'Put it back' })).toBeInViewport({ ratio: 1 })
  expect(await arm.evaluate(box => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0)
})

for (const [name, words, size] of [
  ['upright', 'large', { width: 320, height: 568 }],
  ['upright', 'normal', { width: 320, height: 568 }],
  ['sideways', 'normal', { width: 667, height: 375 }],
] as const) {
  test(`with Steady hands on a small phone ${name}, in ${words} words, the four corners and both ways out of them are all in sight`, async ({ page }) => {
    // 1. Set up: at the printer, with a letterbox flap to print, which is wide and flat
    await carryOn(page, 'which-way-up', { size, prefs: { words, hasSteadyHands: true }, patch: { asked: ['letterbox-flap'], measured: ['letterbox-flap'], fitted: {} } })
    await player(page).pressA()

    // 2. Do one thing: print it in PETG
    await page.getByRole('dialog').getByText('PETG').click()
    await page.getByRole('button', { name: /^Print it/ }).click()
    await expect(page.getByRole('button', { name: 'A line instead' })).toBeVisible()

    // 3. Check: nothing has to be scrolled to
    await allInSight(page)
  })
}

/** One of the Playtest page's villages, kept on this phone as if you had been playing it already. */
async function carryOn(page: Page, moment: string, { size = { width: 320, height: 568 }, prefs = { words: 'large' }, patch = {} }: { size?: { width: number, height: number }, prefs?: object, patch?: object } = {}) {
  await page.setViewportSize(size)
  await page.addInitScript(kept => localStorage.setItem('lf-prefs', kept), JSON.stringify(prefs))
  const village = MOMENTS.find(({ id }) => id === moment)!
  const payload = { ...village, save: { ...village.save, ...patch } }
  const record = JSON.stringify({ v: 1, seq: 1, sum: checksum(JSON.stringify(payload)), payload })
  await page.addInitScript(kept => localStorage.setItem('CapacitorStorage.lf:village.a', kept), record)
  await page.goto('/')
  await page.getByRole('button', { name: /^Carry on/ }).click()
}

/** Every button there is to see. Some pictures have more, for keys and screen readers alone. */
async function allInSight(page: Page) {
  const open = page.getByRole('dialog')
  await expect(open).toBeVisible()
  for (const button of await open.locator('button:not(.sr-only, .sr-only *)').all())
    await expect(button).toBeInViewport({ ratio: 1 })
  expect(await open.locator('.lf-more').evaluateAll(all => all.map(box => box.scrollHeight - box.clientHeight).filter(over => over > 1))).toEqual([])
}
