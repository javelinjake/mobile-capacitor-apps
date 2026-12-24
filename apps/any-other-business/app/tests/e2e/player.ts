import type { Meters, Save, Side, Term } from '@ld/any-other-business-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** Everything in the middle, so nothing a test does by chance ends the term. */
export const LEVEL: Meters = { residents: 50, budget: 50, echo: 50, ducks: 50 }

interface Hook { __aobPlaytest: { change: (part: Partial<Save>) => void, save: () => Save } }

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__aobPlaytest.save())
}

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__aobPlaytest.change(change), part)
}

/** Changes the term being played, and nothing else in the save. Moving it on fills in the decisions it skips. */
export async function changeTerm(page: Page, part: Partial<Term>) {
  const term = { ...(await readSave(page)).term!, ...part }
  while (term.decisions.length < term.count)
    term.decisions = [...term.decisions, { motion: 'car', regular: 'nigel', side: 'yes', after: LEVEL }]
  await changeSave(page, { term })
}

/** Opens the game with the question about counting already answered, so it doesn't come up on a second launch. */
export async function openGame(page: Page, save?: Partial<Save>) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Any Other Business' })).toBeVisible()
  const { settings } = await readSave(page)
  await changeSave(page, { settings: { ...settings, shareCounts: false }, ...save })
}

/** Waits for anything sliding, fading or landing to finish. */
export function settled(page: Page) {
  return page.waitForFunction(() => document.getAnimations().every(animation => animation.playState !== 'running'))
}

/** Straight into the first meeting, past Mr Rook's welcome. */
export async function openMeeting(page: Page, save?: Partial<Save>) {
  await openGame(page, save)
  await page.getByRole('button', { name: /^Start a new term/ }).click()
  await vote(page, 'yes')
}

export const card = (page: Page) => page.getByTestId('motion-card')

/** Presses a button, and waits for the vote to finish playing out. */
export async function vote(page: Page, side: Side) {
  const { term } = await readSave(page)
  await page.getByRole('button', { name: side === 'yes' ? /^(?:Approve|Accept It’s an honour)/ : /^(?:Reject|Accept It’s a mistake)/ }).click()
  await expect(page.locator(`[data-testid="gone-card"][data-motion="${term!.current}"]`)).toHaveCount(0)
}

/** Drags the card with a pointer, in steps, as a finger would. Leaves the pointer down. */
export async function dragCard(page: Page, distance: number) {
  const box = (await card(page).boundingBox())!
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + distance / 2, from.y, { steps: 4 })
  await page.mouse.move(from.x + distance, from.y, { steps: 4 })
}

/** Votes until the minutes come out, keeping the meters level. */
export async function finishMeeting(page: Page) {
  while ((await readSave(page)).term!.showing === 'motion') {
    await changeTerm(page, { meters: LEVEL })
    await vote(page, 'yes')
  }
  await expect(page.getByRole('heading', { name: /^Minutes/ })).toBeVisible()
}

/** The end of the free term, and the first time anybody sees the ducks' majority. */
export async function openDismissal(page: Page) {
  await openMeeting(page)
  await changeTerm(page, { ending: 'ducks-majority', endingIsNew: true, count: 42, facts: ['lake'] })
  await changeSave(page, { endings: ['ducks-majority'], bestMonths: 11, termsPlayed: 1, freeTermUsed: true, byLaws: ['lake'] })
  await expect(page.getByRole('heading', { name: 'The ducks have a majority' })).toBeVisible()
}
