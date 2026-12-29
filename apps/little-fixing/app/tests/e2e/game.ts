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

  const phone = {
    main,
    speech,

    /** From the title page into your room, on the first morning, with Bex heard out. */
    async start() {
      await page.goto('/')
      await page.getByRole('button', { name: 'Start' }).click()
      await page.getByRole('button', { name: 'Get up' }).click()
      await phone.listen()
    },

    /** Holds an arrow down, through any doors, until you are here. Pick a tile something stops you at, or you may walk past it. */
    async holdUntil(direction: Direction, room: string, tile: string) {
      await arrow(direction).hover()
      await page.mouse.down()
      await expect(main).toHaveAttribute('data-room', room, { timeout: 15_000 })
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
      // The words alone are not enough: what to do next can say the same before you have turned.
      await expect(main).toHaveAttribute('data-facing', direction)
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

    /** Slides the callipers shut on each size, and writes it down. */
    async measure() {
      const callipers = page.getByRole('slider', { name: 'Callipers' })
      const write = page.getByRole('button', { name: 'Write it down' })
      const list = page.getByRole('list', { name: 'Sizes' }).getByRole('listitem')
      // Counting does not wait for the page to open, and none of nothing is measured very quickly.
      await expect(list.first()).toBeVisible()
      for (let sizes = await list.count(); sizes > 0; sizes--) {
        await expect(write).toHaveAttribute('aria-disabled', 'true')
        // Round something they close, and in a hole they open: one end or the other.
        await expect(async () => {
          for (const end of ['Home', 'End']) {
            await callipers.press(end)
            if (await write.getAttribute('aria-disabled') === 'false')
              return
          }
          await expect(write).toHaveAttribute('aria-disabled', 'false', { timeout: 300 })
        }).toPass()
        await write.click()
      }
      await phone.listen()
    },

    /** Down the stairs and out to the gate to measure it, and back to stand at the printer. */
    async measureTheGate() {
      await phone.holdUntil('down', 'garden', '13,10')
      await pressA('Measure the gate')
      await phone.measure()
      await phone.holdUntil('up', 'bedroom', '5,1')
      await phone.step('right', '6,1')
      await phone.step('right', '7,1')
      await phone.face('up', 'Use the printer')
    },

    /** Turns the phone on its side, or back. */
    async turn() {
      const { width, height } = page.viewportSize()!
      await page.setViewportSize({ width: height, height: width })
      await expect(main).toHaveAttribute('data-shape', height > width ? 'sideways' : 'upright')
    },
  }
  return phone
}
