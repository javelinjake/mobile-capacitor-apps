import type { Save } from '@ld/half-time-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** The day every test is played on: the first daily grid. */
export const CHRISTMAS_EVE = '2026-12-24'
const NINE_IN_THE_MORNING = new Date(2026, 11, 24, 9)

interface Hook { __halfTimePlaytest: { change: (part: Partial<Save>) => void, save: () => Save, setPace: (pace: number) => void } }

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__halfTimePlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__halfTimePlaytest.save())
}

/** How many times faster a day goes by. */
export function setPace(page: Page, pace: number) {
  return page.evaluate(times => (globalThis as unknown as Hook).__halfTimePlaytest.setPace(times), pace)
}

/** Opens the game on Christmas Eve 2026, whatever day the test runs on. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.clock.setFixedTime(NINE_IN_THE_MORNING)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Twelve days' })).toBeVisible()
  if (save)
    await changeSave(page, save)
}

/** From home to the first second of a day. */
export async function kickOff(page: Page, day: RegExp, pace = 1) {
  await page.getByRole('button', { name: day }).click()
  await setPace(page, pace)
  await page.getByRole('button', { name: 'Kick off' }).click()
  // The first go at a day has a card to read first.
  const card = page.getByRole('dialog', { name: 'Hold the grid at 50' })
  if (await card.isVisible())
    await card.getByRole('button', { name: 'Kick off' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
}

/** The frequency on the dial right now. */
export async function readHertz(page: Page): Promise<number> {
  const label = await page.getByRole('img', { name: /^Frequency / }).getAttribute('aria-label')
  return Number(label!.match(/[\d.]+/)![0])
}
