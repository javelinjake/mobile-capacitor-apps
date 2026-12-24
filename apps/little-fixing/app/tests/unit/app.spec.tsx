import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { session } from '@/game/game'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { BED, GATE, playerOf, PRINTER } from './play'

/** The whole app on a pretend phone: no Phaser, and a phone that writes down which colour its clock was asked to be. */
const phone = vi.hoisted(() => ({ clock: [] as string[] }))
vi.mock('@/world/world', () => ({ createWorld: () => ({ resize: () => {}, destroy: () => {}, tileAt: () => null }) }))
vi.mock('@ld/native', async original => ({
  ...await original<typeof import('@ld/native')>(),
  setStatusBarAppearance: async ({ light }: { light: boolean }) => void phone.clock.push(light ? 'light' : 'dark'),
}))

let size = { width: 390, height: 844 }
function turnTo(width: number, height: number) {
  size = { width, height }
  act(() => void window.dispatchEvent(new Event('resize')))
}
const game = playerOf(session)
/** Does something to the game, and lets the page catch up. */
const play = (what: () => unknown) => act(() => void what())

beforeEach(() => {
  phone.clock.length = 0
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
  vi.stubGlobal('devicePixelRatio', 2)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => size.width)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => size.height)
})
afterEach(() => {
  cleanup()
  session.startAgain()
  updatePrefs(DEFAULTS)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** The gate measured, and the plastic page open at the printer. */
function openThePlastics() {
  play(() => {
    game.listen()
    game.goOut()
    game.goTo(GATE)
    game.listen()
    game.goUp()
    game.goTo(PRINTER)
  })
  return screen.getByRole('dialog', { name: 'Gate handle' })
}
const place = ({ style }: HTMLElement) => [style.left, style.top, style.width, style.height].map(Number.parseFloat)

describe('leaving the app', () => {
  it.each([
    ['another app comes over it', () => window.dispatchEvent(new Event('blur'))],
    ['it goes away', () => document.dispatchEvent(new Event('visibilitychange'))],
  ])('lets go of a held arrow when %s', (_, leave) => {
    // 1. Set up: walking right
    turnTo(390, 844)
    render(<App />)
    play(() => {
      game.listen()
      session.hold('pad', 'right')
      game.pass(0.05)
    })
    const { at } = session.getShown()

    // 2. Do one thing: leave
    play(leave)
    play(() => game.pass(1))

    // 3. Check: you finished that step, and took no more
    expect(session.getShown().at).toEqual(at)
  })
})

describe('a thumb resting on the game', () => {
  /** Puts a finger down, and says whether the phone was told it is not a long press. */
  function isLeftAlone(on: Element) {
    const touch = createEvent.touchStart(on)
    fireEvent(on, touch)
    return touch.defaultPrevented
  }

  it('is never taken for a long press, so holding an arrow does not buzz a second time', () => {
    // 1. Set up: Bex talking, and then the buttons for each way of walking, upright and sideways
    turnTo(390, 844)
    render(<App />)
    const held = [screen.getByTestId('speech'), screen.getByTestId('village')].map(isLeftAlone)
    play(() => game.listen())

    // 2. Do one thing: rest a thumb on every one of them
    for (const [width, height] of [[390, 844], [844, 390]] as const) {
      turnTo(width, height)
      for (const [walk, pad] of [['arrows', 'middle'], ['joystick', 'joystick'], ['follow', 'follow']] as const) {
        act(() => updatePrefs({ upright: { walk, size: 'medium' }, sideways: { walk, size: 'medium' } }))
        held.push(isLeftAlone(screen.getByTestId(pad)))
      }
      act(() => updatePrefs(DEFAULTS))
      held.push(...['Walk up', 'Walk down', 'Walk left', 'Walk right', 'A', /^B:/].map(name => isLeftAlone(screen.getByRole('button', { name }))))
    }

    // 3. Check: all of them, and an ordinary button is still an ordinary button
    expect(held).not.toContain(false)
    expect(held).toHaveLength(20)
    expect(isLeftAlone(screen.getByRole('button', { name: 'Controls' }))).toBe(false)
  })
})

describe('the phone’s own clock and battery', () => {
  it('are light over your room and the night, and dark over the handheld and the garden by day', () => {
    // 1. Set up: upright, in your room in the morning
    turnTo(390, 844)
    render(<App />)
    play(() => game.listen())
    const now = () => phone.clock.at(-1)
    const seen = [now()]

    // 2. Do one thing: turn the phone, go outside, stay out until dark, and turn it back
    turnTo(844, 390)
    seen.push(now())
    play(() => game.goOut())
    seen.push(now())
    play(() => game.waitUntil(22 * 60))
    seen.push(now())
    turnTo(390, 844)
    seen.push(now())

    // 3. Check
    expect(seen).toEqual(['dark', 'light', 'dark', 'light', 'dark'])
  })
})

describe('where the plastics go', () => {
  it('is the little screen on an ordinary phone, and the whole handheld on the smallest', () => {
    // 1. Set up: an ordinary phone, with the page open
    turnTo(390, 844)
    render(<App />)
    const [, , , ordinary] = place(openThePlastics())

    // 2. Do one thing: the same on a phone 320 by 568
    turnTo(320, 568)
    const [left, , width, smallest] = place(screen.getByRole('dialog', { name: 'Gate handle' }))

    // 3. Check: less than half the first, and nearly all of the second
    expect(ordinary).toBeLessThan(844 / 2)
    expect(smallest).toBeGreaterThan(500)
    expect([left, width]).toEqual([8, 304])
  })

  it('is the right half sideways, with the buttons gone and what the printer says still there', () => {
    // 1. Set up: sideways
    turnTo(844, 390)
    render(<App />)

    // 2. Do one thing: open it
    const page = openThePlastics()

    // 3. Check: from the middle to the edge, and nothing half covered
    expect(place(page)).toEqual([422, 0, 422, 390])
    expect(screen.queryByRole('button', { name: 'Walk up' })).toBeNull()
    expect(screen.getByTestId('printer').textContent).toBe('Printer idle')
  })
})

describe('sitting on the bed', () => {
  it('has a button that says how to stop', () => {
    // 1. Set up: beside the bed
    turnTo(390, 844)
    render(<App />)

    // 2. Do one thing: sit down
    play(() => {
      game.listen()
      game.goTo(BED)
      game.listen()
    })

    // 3. Check: A now stands you up
    expect(screen.getByRole('button', { name: 'A: Stand up' })).toBeTruthy()
  })
})
