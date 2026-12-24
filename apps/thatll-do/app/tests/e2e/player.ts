import type { Flock, Save } from '@ld/thatll-do-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** A Thursday, so there is a trial on and it is not about to change. */
const CHRISTMAS_EVE = new Date(2026, 11, 24, 9)

interface Hook {
  __thatllDoPlaytest: { change: (part: Partial<Save>) => void, save: () => Save, skipDays: (days: number) => void }
  __thatllDoPlaytestFlock: Flock
}

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__thatllDoPlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__thatllDoPlaytest.save())
}

/** Opens the game on Christmas Eve 2026, whatever day the test runs on. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.clock.setFixedTime(CHRISTMAS_EVE)
  await page.goto('/')
  await expect(page.getByText('sheep in your flock')).toBeVisible()
  if (save)
    await changeSave(page, save)
}

/** Somebody who has got this far, with two stars all the way. They have seen the cards that show once. */
export function upTo(field: number, flock: number): Partial<Save> {
  const fields: Save['fields'] = {}
  for (let id = 1; id < field; id++)
    fields[id] = { stars: 2, best: 60, arrived: 10 }
  return { flock, fields, seen: { howToRun: true, distance: true } }
}

/** Sends the dog a few steps up the field, which starts the clock, and stops it. */
export async function setOff(page: Page) {
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(() => (globalThis as unknown as Hook).__thatllDoPlaytestFlock.seconds > 0)
  await page.keyboard.up('ArrowUp')
}

/** Puts all but this many through the gate, as if the dog had, and the rest in a far corner. */
export function bringHome(page: Page, { out, seconds }: { out: number, seconds?: number }) {
  return page.evaluate(({ out, seconds }) => {
    const flock = (globalThis as unknown as Hook).__thatllDoPlaytestFlock
    const home = flock.count - out
    for (let i = 0; i < flock.count; i++) {
      flock.home[i] = i < home ? 1 : 0
      flock.x[i] = i < home ? 160 + (i % 10) * 8 : 30 + (i - home) * 14
      flock.y[i] = i < home ? 20 + Math.floor(i / 10) * 8 : 300
    }
    if (seconds !== undefined)
      flock.seconds = seconds
  }, { out, seconds })
}
