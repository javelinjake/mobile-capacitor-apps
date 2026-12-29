import type { Save } from '@ld/flea-market-core'
import type { Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** Every test is played on a Sunday, so the fair is on. */
export const SUNDAY = '2026-12-27'
const SIX_IN_THE_EVENING = new Date(2026, 11, 27, 18)
export const JUST_AFTER_MIDNIGHT = new Date(2026, 11, 28, 0, 5)

interface Hook { __fleaMarketPlaytest: { change: (part: Partial<Save>) => void, save: () => Save, skipDays: (days: number) => void } }

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__fleaMarketPlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__fleaMarketPlaytest.save())
}

export function skipDays(page: Page, days: number) {
  return page.evaluate(count => (globalThis as unknown as Hook).__fleaMarketPlaytest.skipDays(count), days)
}

/** Opens the game on the first Sunday of the fair, whatever day the test runs on. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.clock.setFixedTime(SIX_IN_THE_EVENING)
  await page.goto('/')
  await expect(page.getByRole('button', { name: /^(Open the stall|Back to the stall|Carry on)$/ })).toBeVisible()
  if (save)
    await changeSave(page, save)
}

export async function openStall(page: Page, save?: Partial<Save>) {
  await openGame(page, save)
  await page.getByRole('button', { name: 'Open the stall' }).click()
  await expect(page.getByRole('group', { name: 'Your stall' })).toBeVisible()
}

/** What is in each space, by name. Null is empty. */
async function readStall(page: Page): Promise<(string | null)[]> {
  const labels = await page.getByRole('group', { name: 'Your stall' }).getByRole('button').evaluateAll(spaces => spaces.map(space => space.getAttribute('aria-label') ?? ''))
  return labels.map(label => label.startsWith('Empty') ? null : label.split(',')[0]!)
}

const spaceAt = (page: Page, at: number) => page.getByRole('group', { name: 'Your stall' }).getByRole('button').nth(at)
const vanButton = (page: Page) => page.getByRole('button', { name: /^Get the next thing out/ })

function findPair(stall: readonly (string | null)[]): [number, number] | null {
  for (const [from, name] of stall.entries()) {
    const to = name === null ? -1 : stall.indexOf(name, from + 1)
    if (to >= 0)
      return [from, to]
  }
  return null
}

/** Every stall there is, so that a change to any of them shows. */
async function readDays(page: Page) {
  const { today, fairs } = await readSave(page)
  return { today, fairs }
}

/** Gets things out until there are two the same. */
export async function getTwoTheSame(page: Page): Promise<[number, number]> {
  for (;;) {
    const pair = findPair(await readStall(page))
    if (pair)
      return pair
    const before = await readDays(page)
    await vanButton(page).click()
    await expect.poll(() => readDays(page)).not.toEqual(before)
  }
}

/** Puts one thing on another with taps, or with a finger that never lets go. */
export async function putTogether(page: Page, [from, to]: [number, number], how: 'taps' | 'a drag' = 'taps') {
  const before = await readDays(page)
  if (how === 'taps') {
    await spaceAt(page, from).click()
    await spaceAt(page, to).click()
  }
  else {
    const [start, end] = [(await spaceAt(page, from).boundingBox())!, (await spaceAt(page, to).boundingBox())!]
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 })
    await page.mouse.up()
  }
  await expect.poll(() => readDays(page)).not.toEqual(before)
}

/** Whoever can be served now. */
export const readyCustomer = (page: Page) => page.getByRole('list', { name: 'Customers' }).getByRole('button', { name: /You’ve got one/ }).first()

/** Makes things until somebody can be served. */
export async function makeSomethingWanted(page: Page, how: 'taps' | 'a drag' = 'taps') {
  while (!await readyCustomer(page).isVisible())
    await putTogether(page, await getTwoTheSame(page), how)
}

/** Serves somebody at whatever they offer, and says what that was. */
export async function sellAtTheFirstOffer(page: Page): Promise<string> {
  await readyCustomer(page).click()
  const take = page.getByRole('button', { name: /^Take / })
  const offer = (await take.textContent())!.replace('Take ', '')
  await take.click()
  await expect(page.getByRole('heading', { name: `Sold for ${offer}` })).toBeVisible()
  await page.getByRole('button', { name: 'Back to the stall' }).click()
  return offer
}

/** A person who taps everything twice: two taps in one place, a tenth of a second apart, whatever the first one did. */
export async function doubleTap(page: Page, what: Locator) {
  await expect(what).toBeVisible()
  // Time to see it. Any sooner, and this is the second half of whatever opened it.
  await page.waitForTimeout(500)
  const { x, y, width, height } = (await what.boundingBox())!
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  await page.waitForTimeout(100)
  await page.touchscreen.tap(x + width / 2, y + height / 2)
}

export async function packUp(page: Page) {
  await page.getByRole('button', { name: /^Pack up/ }).click()
  await page.getByRole('dialog', { name: /^Pack up/ }).getByRole('button', { name: 'Pack up' }).click()
}
