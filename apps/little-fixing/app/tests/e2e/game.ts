import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

export type Direction = 'up' | 'down' | 'left' | 'right'

/** The things a player does, on whichever buttons are on screen. */
export function player(page: Page) {
  const main = page.getByRole('main')
  const arrow = (direction: Direction) => page.getByRole('button', { name: `Walk ${direction}` })
  const speech = page.getByTestId('speech')

  async function pressA(hint?: string) {
    if (hint)
      await expect(page.getByTestId('action')).toContainText(hint)
    await page.getByRole('button', { name: /^A(?::|$)/ }).click()
  }

  return {
    main,
    speech,

    /** Holds an arrow down until you are on this tile. Pick one something stops you at, or you may walk past it. */
    async holdUntil(direction: Direction, tile: string) {
      await arrow(direction).hover()
      await page.mouse.down()
      await expect(main).toHaveAttribute('data-at', tile)
      await page.mouse.up()
    },

    /** One press of an arrow, which is one tile. */
    async step(direction: Direction, tile: string) {
      await arrow(direction).click()
      await expect(main).toHaveAttribute('data-at', tile)
    },

    /** Turns to face something there is no walking into. */
    async face(direction: Direction, hint: string) {
      await arrow(direction).click()
      await expect(page.getByTestId('action')).toContainText(hint)
    },

    /** Presses A, once it says it will do this. */
    pressA,

    /** Hears someone out, one press of A to a line. */
    async listen() {
      await expect(speech).toBeVisible()
      while (await speech.isVisible()) {
        const words = await speech.textContent()
        await pressA()
        await expect.poll(async () => await speech.isVisible() ? await speech.textContent() : '').not.toBe(words)
      }
    },

    /** Turns the phone on its side, or back. */
    async turn() {
      const { width, height } = page.viewportSize()!
      await page.setViewportSize({ width: height, height: width })
      await expect(main).toHaveAttribute('data-shape', height > width ? 'sideways' : 'upright')
    },
  }
}
