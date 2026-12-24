import type { Game, Save } from '@ld/treble-top-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** The night every test is played on. */
export const CHRISTMAS_EVE = '2026-12-24'
const SIX_IN_THE_EVENING = new Date(2026, 11, 24, 18)

interface Hook { __trebleTopPlaytest: { change: (part: Partial<Save>) => void, save: () => Save, skipDays: (days: number) => void } }

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__trebleTopPlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__trebleTopPlaytest.save())
}

export function skipDays(page: Page, days: number) {
  return page.evaluate(count => (globalThis as unknown as Hook).__trebleTopPlaytest.skipDays(count), days)
}

/** Opens the game on Christmas Eve 2026, whatever day the test runs on. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.clock.setFixedTime(SIX_IN_THE_EVENING)
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Tonight’s run/ })).toBeVisible()
  if (save)
    await changeSave(page, save)
}

/** From home to the first match of a run, past the warm-up. */
export async function startRun(page: Page, save?: Partial<Save>) {
  await openGame(page, { warmedUp: true, ...save })
  await page.getByRole('button', { name: 'New run' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
}

/** Straight up, as hard as a good throw needs. Points on the screen in the design, and milliseconds. */
const GOOD_FLICK = { far: 140, ms: 90 }

/**
 * A flick recorded once and played back with a finger. Where the finger is at each frame is worked out from the time it
 * really is, so it is the same flick however slowly the machine draws.
 */
export async function flick(page: Page, { far, ms } = GOOD_FLICK) {
  await page.getByRole('application').evaluate(async (pad, { far, ms }) => {
    const { left, top, width, height } = pad.getBoundingClientRect()
    const scale = width / 390
    const from = { x: left + width / 2, y: top + height * 0.85 }
    const send = (type: string, up: number) => pad.dispatchEvent(new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
      clientX: from.x,
      clientY: from.y - up * scale,
    }))
    send('pointerdown', 0)
    await new Promise(resolve => setTimeout(resolve, 150))
    const startedAt = performance.now()
    for (let gone = 0; gone < ms;) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      gone = Math.min(ms, performance.now() - startedAt)
      send('pointermove', far * gone / ms)
    }
    send('pointerup', far)
  }, { far, ms })
}

/** The run being played: this phone’s own, or tonight’s. */
async function readGame(page: Page): Promise<Game> {
  const { play, nights } = await readSave(page)
  return (new URL(page.url()).pathname.startsWith('/tonight') ? nights[CHRISTMAS_EVE]! : play!).game
}

/** One dart, and no going on until it has landed. */
export async function throwDart(page: Page) {
  const thrown = (await readGame(page)).darts.length
  await flick(page)
  await expect.poll(async () => (await readGame(page)).darts.length).toBe(thrown + 1)
}

/** Throws until the match is over, one way or the other. */
export async function finishMatch(page: Page) {
  do
    await throwDart(page)
  while ((await readGame(page)).stage === 'throwing')
}

/** Everything but the last dart of this match: the next one to score anything wins it. */
export async function skipToTheLastDart(page: Page) {
  const { play } = await readSave(page)
  const { game } = play!
  await changeSave(page, { play: { ...play!, game: { ...game, match: { ...game.match, score: game.match.target - 1 } } } })
}

/**
 * One dart left and everything still to get, holding nothing that could save it. Mats are dealt by chance, and Dog leg
 * wins a match on misses alone, so nobody can be sure of losing with whatever they happened to pick.
 */
export async function skipToCertainDefeat(page: Page) {
  const { play } = await readSave(page)
  const { game } = play!
  await changeSave(page, { play: { ...play!, game: { ...game, run: { ...game.run, mats: ['fat', 'heavy'] }, match: { ...game.match, score: 0, dartsLeft: 1 } } } })
}
