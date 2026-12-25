import type { Save } from '@ld/mother-dough-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** The morning every test starts on. Late in a second, when a clock on the screen, which ticks in whole ones, is furthest behind. */
const BOXING_DAY = new Date(2026, 11, 26, 9, 20, 0, 900)
export const HOUR = 3_600_000
export const DAY = 24 * HOUR
/** The one link the pretend server has a piece behind. */
export const FRIENDS_LINK = '/gift/DOUGHLNE'

interface Hook { __motherDoughPlaytest: { change: (part: Partial<Save>) => void, save: () => Save, skipTime: (time: number) => void } }

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__motherDoughPlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__motherDoughPlaytest.save())
}

/** Moves the game's clock on. It goes back when the page is loaded again. */
export function skipTime(page: Page, time: number) {
  return page.evaluate(ms => (globalThis as unknown as Hook).__motherDoughPlaytest.skipTime(ms), time)
}

/** Opens the app on Boxing Day 2026, whatever day the test runs on. */
export async function open(page: Page, place = '/') {
  await page.clock.setFixedTime(BOXING_DAY)
  await page.goto(place)
}

/** Opens a friend's link and calls him Gerald. The question about reminders is put off, for the tests that aren't about it. */
export async function takeHimHome(page: Page, name = 'Gerald') {
  await open(page, FRIENDS_LINK)
  await page.getByLabel('Name on the jar').fill(name)
  await page.getByRole('button', { name: 'Take him home' }).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
}

export async function noQuestions(page: Page) {
  const { settings } = await readSave(page)
  await changeSave(page, { settings: { ...settings, reminders: 'off' } })
}

/** Long enough for him to double, whatever the kitchen, and not so long that he has sunk back. */
export const letHimDouble = (page: Page) => skipTime(page, 8 * HOUR)

export async function feedHim(page: Page) {
  await page.getByRole('button', { name: 'Feed him' }).click()
  await page.getByRole('button', { name: 'Stir it in' }).click()
  await expect(page.getByRole('button', { name: 'Full for now' })).toBeVisible()
}
