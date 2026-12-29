import type { Page } from '@playwright/test'
import type { Festival } from '../../src/lib/game/festival'
import type { FieldStage } from '../../src/lib/stage'

declare global {
  // The running game and the field it is drawn on, in every build that is not a live one (App.tsx, FestivalScreen.tsx).
  // eslint-disable-next-line vars-on-top
  var __mudfest: Festival
  // eslint-disable-next-line vars-on-top
  var __mudfestStage: FieldStage | null
}

/**
 * As it is on a phone with no 3D to give: the flat field, which plays the same. A test machine has no graphics card, and
 * takes half a second over every frame of the real one.
 */
export function withoutGraphics(page: Page) {
  return page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : (original as (...args: unknown[]) => unknown).call(this, kind, ...rest)
    } as typeof original
  })
}

/** Where a place on the field is on the screen, for a finger to go to. */
export function placeOnScreen(page: Page, x: number, y: number): Promise<{ x: number, y: number }> {
  return page.evaluate(([fx, fy]) => {
    const box = document.querySelector('[data-testid="field"]')!.getBoundingClientRect()
    const [px, py] = globalThis.__mudfestStage!.picture.screenAt(fx!, fy!, 0)
    return { x: box.left + px, y: box.top + py }
  }, [x, y])
}

/** The field is drawn and the camera has stopped moving, so a tap lands where it was aimed. */
export async function settled(page: Page) {
  await page.waitForSelector('[data-drawn]')
  let last = await placeOnScreen(page, 7, 12)
  await page.waitForFunction(() => globalThis.__mudfestStage !== null)
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(150)
    const now = await placeOnScreen(page, 7, 12)
    if (Math.hypot(now.x - last.x, now.y - last.y) < 0.5)
      return
    last = now
  }
}

export const skip = (page: Page, seconds: number) => page.evaluate(much => globalThis.__mudfest.skip(much), seconds)

/** Straight into a day with the gates open, for a test about what happens in the field. */
export async function openTheGates(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: /Start Friday/ }).click()
  await page.getByRole('button', { name: /Book them/ }).click()
  await page.getByRole('button', { name: 'Open the gates' }).click()
  await settled(page)
}
