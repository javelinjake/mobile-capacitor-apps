import type { Save, Scoop } from '@ld/high-tide-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'
import { fitBeach } from '../../src/lib/drawing/view'

/** The day every test is played on: the first daily beach. */
export const CHRISTMAS_EVE = '2026-12-24'
const NINE_IN_THE_MORNING = new Date(2026, 11, 24, 9)

interface Hook {
  __highTidePlaytest: {
    change: (part: Partial<Save>) => void
    save: () => Save
    openEverything: () => void
    tideSum: (beach: string, scoops: readonly Scoop[]) => string
    drawRealSlowly: () => Promise<'real' | 'flat'>
  }
}

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__highTidePlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__highTidePlaytest.save())
}

export function openEverything(page: Page) {
  return page.evaluate(() => (globalThis as unknown as Hook).__highTidePlaytest.openEverything())
}

export function sumInBrowser(page: Page, beach: string, scoops: readonly Scoop[]): Promise<string> {
  return page.evaluate(([id, digging]) => (globalThis as unknown as Hook).__highTidePlaytest.tideSum(id, digging), [beach, scoops] as const)
}

/** The lifelike picture, which a computer with no graphics chip is not given unless it is asked for. Says which there is. */
export function drawRealSlowly(page: Page) {
  return page.evaluate(() => (globalThis as unknown as Hook).__highTidePlaytest.drawRealSlowly())
}

/** Opens the game on Christmas Eve 2026, whatever day the test runs on, with faster tides so nobody waits. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.clock.setFixedTime(NINE_IN_THE_MORNING)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'High Tide' })).toBeVisible()
  const { settings } = await readSave(page)
  await changeSave(page, { settings: { ...settings, fasterTides: true, remind: false }, ...save })
}

/** Turns a place on the beach into one on the page, whatever size the screen is. */
async function placer(page: Page) {
  await expect(page.getByRole('application')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const room = await page.evaluate(() => {
    const beach = document.querySelector('[role="application"]')!.parentElement!
    const height = (selector: string) => beach.querySelector(selector)!.getBoundingClientRect().height
    const { left, top, width, height: tall } = beach.getBoundingClientRect()
    return { left, top, width, height: tall, title: height(':scope > header'), panel: height(':scope > div:last-of-type') }
  })
  const view = fitBeach(room)
  return (x: number, y: number) => [room.left + view.left + x * view.scale, room.top + view.top + y * view.scale] as const
}

/** One scoop, dragged as a finger would, in the beach's own measures. */
export async function drag(page: Page, { x1, y1, x2, y2 }: Omit<Scoop, 'dig'>) {
  const at = await placer(page)
  await page.mouse.move(...at(x1, y1))
  await page.mouse.down()
  await page.mouse.move(...at((x1 + x2) / 2, (y1 + y2) / 2), { steps: 3 })
  await page.mouse.move(...at(x2, y2), { steps: 3 })
  await page.mouse.up()
}

export const letTheTideIn = (page: Page) => page.getByRole('button', { name: 'Let the tide in' }).click()

/** The panel once the last wave has gone. A tide is about nine seconds with faster tides on. */
export async function waitForTheEnd(page: Page, how: 'Still standing' | 'Washed away') {
  await expect(page.getByRole('heading', { name: how })).toBeVisible({ timeout: 25_000 })
}

/** One wall across the front of the first castle: enough for all three stars. */
export const ONE_WALL = { x1: 160, y1: 392, x2: 230, y2: 392 }
