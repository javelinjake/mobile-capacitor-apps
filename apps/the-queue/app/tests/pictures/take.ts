import type { Save } from '@ld/the-queue-core'
import type { Page } from '@playwright/test'
import { change, open } from '../e2e/player'

export const TICKET = { wanted: 'A sit down', waited: 17_820, rumours: ['bus', 'cheese', 'free'] } satisfies Save['ticket']
const REACHED = [0, 60, 360, 1080, 2600, 6900, 17_820]
/** About how many join a second in each place. */
const ARRIVALS = [0.125, 0.5, 4, 33, 189, 2500, 0.01]

/** Somebody who has been playing as far as this, with what they'd have bought by then. */
export function queueAt(place: number, people: number, more: Partial<Save['queue']> = {}): Partial<Save['queue']> {
  return { place, people, arrivals: ARRIVALS[place], reached: REACHED.slice(0, place + 1), played: REACHED[place], ...more }
}

/** Puts the game where it's wanted and gives everybody time to walk in. */
export async function goTo(page: Page, path: string, save: Parameters<typeof change>[1]) {
  await open(page)
  await change(page, { step: 'playing', paid: true, away: null, offered: true, ...save })
  await page.evaluate(() => globalThis.__theQueueTesting.pause())
  await open(page, path)
  // What only test builds have.
  await page.addStyleTag({ content: '[data-testing] { display: none !important }' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1500)
}
