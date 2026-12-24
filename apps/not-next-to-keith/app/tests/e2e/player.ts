import type { Person, Save, Wedding } from '@ld/not-next-to-keith-core'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { expect } from '@playwright/test'

/** The day every test is played on: the first daily, Priya and Tom's. */
export const CHRISTMAS_EVE = '2026-12-24'
const NINE_IN_THE_MORNING = new Date(2026, 11, 24, 9)

const WEDDINGS = new URL('../../../core/weddings/', import.meta.url)

function readWedding(file: string, id: string): Wedding {
  const weddings = JSON.parse(readFileSync(new URL(file, WEDDINGS), 'utf8')) as Wedding[]
  return weddings.find(wedding => wedding.id === id)!
}

export const TODAYS_WEDDING = readWedding('daily-2026.json', CHRISTMAS_EVE)
export const SECOND_WEDDING = readWedding('first-two.json', 'second')

interface Hook { __keithPlaytest: { change: (part: Partial<Save>) => void, save: () => Save, skipDays: (days: number) => void } }

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__keithPlaytest.change(change), part)
}

/** The game's hook moves its own idea of the date. The phone's clock carries on. */
export function skipDays(page: Page, days: number) {
  return page.evaluate(count => (globalThis as unknown as Hook).__keithPlaytest.skipDays(count), days)
}

/** Opens the game on Christmas Eve 2026, whatever day the test runs on. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.clock.install({ time: NINE_IN_THE_MORNING })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Not next to\s+Keith/ })).toBeVisible()
  if (save)
    await changeSave(page, save)
}

/** Straight to today's wedding, for a test that is not about the first two. */
export async function openToday(page: Page, save?: Partial<Save>) {
  await openGame(page, { skippedIntro: true, ...save })
  await page.getByRole('button', { name: /^(?:Seat them|Carry on)$/ }).click()
  await expect(page.getByRole('heading', { name: 'Priya and Tom' })).toBeVisible()
}

export const standing = (page: Page, person: Person) => page.locator(`[data-guest="${person}"]`)
export const chair = (page: Page, number: number) => page.locator(`[data-chair="${number}"]`)

/** Tap somebody, then tap a chair. */
export async function seat(page: Page, person: Person, number: number) {
  await standing(page, person).click()
  await chair(page, number).click()
}

/** Seats everybody where the answer puts them. The couple are sitting already. */
export async function seatEverybody(page: Page, wedding: Wedding) {
  for (const [number, person] of wedding.answer.entries()) {
    if (await standing(page, person).count() > 0)
      await seat(page, person, number)
  }
}

/** Drags with a pointer, in steps, as a finger would. */
export async function drag(page: Page, from: { x: number, y: number }, to: { x: number, y: number }) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await page.mouse.move(to.x, to.y, { steps: 4 })
  await page.mouse.up()
}

export async function middleOf(page: Page, selector: string) {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
