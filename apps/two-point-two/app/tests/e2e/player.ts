import type { Save } from '@ld/two-point-two-core'
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** The day every test is played on: the first daily stop, a Thursday. */
export const CHRISTMAS_EVE = '2026-12-24'
const NINE_IN_THE_MORNING = new Date(2026, 11, 24, 9)

interface Hook {
  __twoPointTwoPlaytest: { change: (part: Partial<Save>) => void, save: () => Save }
}

export function changeSave(page: Page, part: Partial<Save>) {
  return page.evaluate(change => (globalThis as unknown as Hook).__twoPointTwoPlaytest.change(change), part)
}

export function readSave(page: Page): Promise<Save> {
  return page.evaluate(() => (globalThis as unknown as Hook).__twoPointTwoPlaytest.save())
}

/** Opens the game on Christmas Eve 2026, whatever day the test runs on, by somebody who knows the five jobs. */
export async function openGame(page: Page, save: Partial<Save> = {}) {
  await page.clock.setFixedTime(NINE_IN_THE_MORNING)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Two Point Two' })).toBeVisible()
  await changeSave(page, { hasLearned: true, ...save })
}

export interface Plan {
  /** Taps instead of holding, for “One finger at a time”. */
  isTapping?: boolean
  /** Comes down off the jack while the new nut still has clicks to go. */
  isEarly?: boolean
  /** Stops here and leaves the pads as they are: what the screen says when it does. */
  until?: string
}

/**
 * Plays the stop on screen from inside the page, the way a player does: reading what it says and putting a different
 * finger to each pad. Playwright's own mouse is only one finger.
 */
export async function playStop(page: Page, plan: Plan = {}) {
  await expect(page.locator('[data-pad="tyre"]')).toBeVisible()
  await page.evaluate(({ isTapping = false, isEarly = false, until }: Plan) => new Promise<void>((resolve) => {
    const fingers: Record<string, number> = { jack: 11, gun: 12, tyre: 13 }
    const pad = (name: string) => document.querySelector<HTMLElement>(`[data-pad="${name}"]`)

    function send(name: string, type: string, across = 0) {
      const target = pad(name)!
      const { left, top, width, height } = target.getBoundingClientRect()
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: fingers[name], pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, clientX: left + width / 2 + across, clientY: top + height / 2 }))
    }
    const press = (name: string) => {
      send(name, 'pointerdown')
      if (isTapping)
        send(name, 'pointerup')
    }
    const letGo = (name: string) => isTapping ? press(name) : send(name, 'pointerup')
    const swipe = () => {
      send('tyre', 'pointerdown')
      if (!isTapping)
        send('tyre', 'pointermove', 60)
      send('tyre', 'pointerup')
    }
    const answers: Record<string, () => void> = {
      'Hold the jack': () => press('jack'),
      'Gun on the nut': () => press('gun'),
      'Loose. Let go of the gun.': () => letGo('gun'),
      'Old tyre off': swipe,
      'New tyre on': swipe,
      'Gun on. Wait for green.': () => press('gun'),
      'Green! Drop the jack.': () => {
        letGo('jack')
        letGo('gun')
      },
    }

    let answered = ''
    function step() {
      const words = document.querySelector('[data-pad="tyre"]') && document.querySelector('[role="status"]')?.textContent
      if (!words || words === until) {
        resolve()
        return
      }
      if (words !== answered) {
        answered = words
        answers[words]?.()
      }
      else if (isEarly && pad('gun')!.textContent!.includes('almost tight') && pad('jack')!.getAttribute('aria-pressed') === 'true') {
        letGo('jack')
      }
      requestAnimationFrame(step)
    }
    step()
  }), plan)
}
