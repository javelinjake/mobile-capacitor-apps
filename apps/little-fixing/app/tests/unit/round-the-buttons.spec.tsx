import type { Session } from '@/game/session'
import type { Prefs } from '@/lib/prefs'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { LOOK_FIRST } from '@/features/buttons/main-button'
import { getGame, openGame, startAgain } from '@/game/game'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { FingerEvent } from './finger-event'
import { playerOf, PRINTER } from './play'

/** The whole app on a pretend phone with no Phaser, where a tap lands on this tile wherever it is: a bit of your floor. */
const FLOOR = { x: 9, y: 8 }
const tapped = vi.hoisted(() => ({ tile: { x: 9, y: 8 } }))
vi.mock('@/world/world', () => ({ createWorld: () => ({ resize: () => {}, destroy: () => {}, tileAt: () => tapped.tile }) }))

let size = { width: 844, height: 390 }
function turnTo(width: number, height: number) {
  size = { width, height }
  act(() => void window.dispatchEvent(new Event('resize')))
}
/** A new one for every test, already past the title page. */
let session: Session
let game: ReturnType<typeof playerOf>
/** Does something to the game, and lets the page catch up. */
const play = (what: () => unknown) => act(() => void what())

beforeEach(async () => {
  await openGame()
  await startAgain()
  session = getGame()!.session
  game = playerOf(session)
  tapped.tile = FLOOR
  vi.stubGlobal('PointerEvent', FingerEvent)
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
  updatePrefs(DEFAULTS)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the ground round the buttons, sideways', () => {
  /** Your room, sideways, with these choices made, and Bex heard out unless you would rather she went on. */
  async function sideways(choices: Partial<Prefs>, isHeardOut = true) {
    turnTo(844, 390)
    act(() => updatePrefs({ ...DEFAULTS, ...choices }))
    render(<App />)
    await vi.waitFor(() => expect(screen.queryByText('Printing the village…')).toBeNull())
    if (isHeardOut)
      play(() => game.listen())
  }
  /** Taps the middle of the screen, on this, and says where you are once any walk is over. */
  function tap(on: Element) {
    fireEvent.pointerDown(on, { clientX: 400, clientY: 300 })
    fireEvent.pointerUp(on, { clientX: 400, clientY: 300 })
    play(() => game.pass(3))
    return session.getShown().at
  }

  it.each([
    ['arrows', 2],
    ['joystick', 2],
    ['follow', 1],
  ] as const)('walks you nowhere when you walk with %s, and the rest of the village still does', async (walk, corners) => {
    // 1. Set up: sideways in your room, walking this way
    await sideways({ sideways: { walk, size: 'medium' } })
    const { at } = session.getShown()

    // 2. Do one thing: tap each quiet corner and round the Controls button, and then the village
    const quiet = screen.getAllByTestId('quiet')
    const after = [...quiet, screen.getByTestId('round-controls')].map(tap)
    const last = tap(screen.getByTestId('village'))

    // 3. Check: a corner for each set of buttons there is, none of them moved you, and the village did
    expect(quiet).toHaveLength(corners)
    expect(after.filter(({ x, y }) => x !== at.x || y !== at.y)).toEqual([])
    expect(last).toEqual(FLOOR)
  })

  it('with "Just tap", counts a near miss of A as A, unless there is something behind it to go to', async () => {
    // 1. Set up: sideways in your room with nothing to walk with, and the Controls page open
    await sideways({ sideways: { walk: 'tap', size: 'medium' } })
    const { at } = session.getShown()
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    // The test page draws everything at 0, 0, so this is just beside A.
    const nearA = () => {
      fireEvent.pointerDown(screen.getByTestId('quiet'), { clientX: 5, clientY: 5 })
      play(() => game.pass(3))
      return { at: session.getShown().at, page: session.getShown().page?.kind }
    }
    const onFloor = nearA()

    // 2. Do one thing: the same with the printer behind it, first under the Controls page and then with that closed
    tapped.tile = PRINTER
    play(() => session.open({ kind: 'controls' }))
    now += LOOK_FIRST
    const onPage = nearA()
    const onPrinter = nearA()

    // 3. Check: A had nothing to do, then it was "Done", and then you went to the printer
    expect(onFloor).toEqual({ at, page: undefined })
    expect(onPage).toEqual({ at, page: undefined })
    expect(onPrinter).toEqual({ at: { x: PRINTER.x, y: PRINTER.y + 1 }, page: 'printer' })
  })

  it('with "Just tap", counts a near miss of B as B while somebody is talking, whatever is behind it', async () => {
    // 1. Set up: Bex on her first line, the printer behind B, and A well out of the way
    await sideways({ sideways: { walk: 'tap', size: 'medium' } }, false)
    vi.spyOn(screen.getByRole('button', { name: /^A/ }), 'getBoundingClientRect').mockReturnValue(new DOMRect(500, 500, 98, 98))
    tapped.tile = PRINTER
    const { line } = session.getShown()

    // 2. Do one thing: come down just beside B
    fireEvent.pointerDown(screen.getByTestId('quiet'), { clientX: 5, clientY: 5 })

    // 3. Check: she has stopped, which is what B does, and not gone on to her second line
    expect(line).not.toBeNull()
    expect(session.getShown().line).toBeNull()
  })

  it('still walks you there with "Just tap", except round Controls, because there is no other way to go', async () => {
    // 1. Set up: sideways in your room, with nothing to walk with
    await sideways({ sideways: { walk: 'tap', size: 'medium' } })
    const { at } = session.getShown()

    // 2. Do one thing: tap round Controls, and then the corner that A and B are in, well away from both
    const after = [screen.getByTestId('round-controls'), screen.getByTestId('quiet')].map(tap)

    // 3. Check: you stood still, and then you walked
    expect(after).toEqual([at, FLOOR])
  })

  it('goes as far round Controls as round the other buttons, and out to the corner of the screen, but only a little way with "Just tap"', async () => {
    // 1. Set up: sideways, with arrows
    await sideways({})
    const past = () => (['top', 'right', 'bottom', 'left'] as const).map(side => screen.getByTestId('round-controls').style[side])
    const withArrows = past()

    // 2. Do one thing: have nothing to walk with but the village
    act(() => updatePrefs({ sideways: { walk: 'tap', size: 'medium' } }))

    // 3. Check: 10 to the top and 54 to the side of the screen, 32 on the inside, and then 8 all round
    expect([withArrows, past()]).toEqual([['-10px', '-54px', '-32px', '-32px'], ['-8px', '-8px', '-8px', '-8px']])
  })

  it('never lies over an arrow or over A and B, and does lie over the ground for following a thumb', async () => {
    // 1. Set up: the walking side under Controls, with arrows
    const isUnder = () => {
      const round = screen.getByTestId('round-controls')
      return [screen.getAllByTestId('quiet').at(0)!, screen.getByRole('button', { name: 'Controls' })].map(other => Boolean(other.compareDocumentPosition(round) & Node.DOCUMENT_POSITION_PRECEDING))
    }
    await sideways({ isSwapped: true, sideways: { walk: 'arrows', size: 'large' } })
    const withArrows = isUnder()
    const followed = () => screen.getByTestId('round-controls').parentElement!.previousElementSibling?.contains(screen.queryByTestId('follow'))

    // 2. Do one thing: follow the thumb instead
    act(() => updatePrefs({ sideways: { walk: 'follow', size: 'medium' } }))

    // 3. Check: whatever comes later is on top. The buttons do, both ways, and the ground a thumb is followed on does not
    expect([withArrows, isUnder(), followed()]).toEqual([[true, true], [true, true], true])
  })

  it('is as large as the buttons you chose, and on the side you chose', async () => {
    // 1. Set up: how far the walking corner and then the A and B corner go to the left of their buttons, in the buttons' own points
    await sideways({})
    const left = () => screen.getAllByTestId('quiet').map(({ style }) => Math.round(Number.parseFloat(style.left)))
    const medium = left()

    // 2. Do one thing: choose large ones, and then swap them over
    act(() => updatePrefs({ sideways: { walk: 'arrows', size: 'large' } }))
    const large = left()
    act(() => updatePrefs({ isSwapped: true }))

    // 3. Check: 54 to the edge of the screen and 32 on the inside, fewer of a larger button's points, and then the other way round
    expect([medium, large, left()]).toEqual([[-54, -32], [-47, -28], [-28, -47]])
  })

  it('is not needed with "Tap the village to walk" off: a tap on the floor does nothing anywhere, until you turn it on', async () => {
    // 1. Set up: the switch off
    await sideways({ tapsToWalk: false })
    const { at } = session.getShown()
    const village = screen.getByTestId('village')
    const off = tap(village)

    // 2. Do one thing: turn it on
    act(() => updatePrefs({ tapsToWalk: true }))

    // 3. Check: the same tap did nothing, and now walks you there
    expect([off, tap(village)]).toEqual([at, FLOOR])
  })

  it('is not there upright, where the buttons are on the handheld', () => {
    // 1. Set up: sideways, with two corners
    turnTo(844, 390)
    render(<App />)
    const sideways = screen.getAllByTestId('quiet').length

    // 2. Do one thing: turn the phone
    turnTo(390, 844)

    // 3. Check: two, and then none
    expect([sideways, screen.queryAllByTestId(/^(quiet|round-controls)$/).length]).toEqual([2, 0])
  })
})
