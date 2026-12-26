import type { Session } from '@/game/session'
import type { Prefs } from '@/lib/prefs'
import { act, cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/App'
import { getGame, openGame, startAgain } from '@/game/game'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { FingerEvent } from './finger-event'
import { BED, playerOf, PRINTER } from './play'

/** The whole app on a pretend phone: no Phaser, and a phone that writes down which colour its clock was asked to be. */
const phone = vi.hoisted(() => ({ clock: [] as string[] }))
vi.mock('@/world/world', () => ({ createWorld: () => ({ resize: () => {}, destroy: () => {}, tileAt: () => ({ x: 9, y: 8 }) }) }))
vi.mock('@ld/native', async original => ({
  ...await original<typeof import('@ld/native')>(),
  setStatusBarAppearance: async ({ light }: { light: boolean }) => void phone.clock.push(light ? 'light' : 'dark'),
}))

/** What the app told Android's Back button to do, and whether the question about counting is up. */
const back = vi.hoisted(() => ({ press: (): boolean | void => {} }))
vi.mock('@ld/native/react', async original => ({
  ...await original<typeof import('@ld/native/react')>(),
  useBackButton: vi.fn(({ onExit }: { onExit: () => boolean | void }) => void (back.press = onExit)),
}))
const counts = vi.hoisted(() => ({ isAsking: false, answerCounts: vi.fn() }))
vi.mock('@/lib/counts', async original => ({
  ...await original<typeof import('@/lib/counts')>(),
  useCounts: vi.fn(() => ({ isOffered: true, isOn: false, isAsking: counts.isAsking })),
  answerCounts: counts.answerCounts,
}))

let size = { width: 390, height: 844 }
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
  phone.clock.length = 0
  counts.isAsking = false
  counts.answerCounts.mockClear()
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

/** Opens the printer's page. */
function openThePrinter() {
  play(() => {
    game.listen()
    game.goTo(PRINTER)
  })
  return screen.getByRole('dialog')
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
      held.push(...screen.queryAllByTestId(/^(quiet|round-controls)$/).map(isLeftAlone))
      held.push(...['Walk up', 'Walk down', 'Walk left', 'Walk right', 'A', /^B:/].map(name => isLeftAlone(screen.getByRole('button', { name }))))
    }

    // 3. Check: all of them, with the ground kept round the sideways ones, and an ordinary button is still an ordinary button
    expect(held).not.toContain(false)
    expect(held).toHaveLength(23)
    expect(isLeftAlone(screen.getByRole('button', { name: 'Controls' }))).toBe(false)
  })
})

describe('the ground round the buttons, sideways', () => {
  /** Your room, sideways, with these choices made and Bex heard out. */
  async function sideways(choices: Partial<Prefs>) {
    vi.stubGlobal('PointerEvent', FingerEvent)
    turnTo(844, 390)
    act(() => updatePrefs({ ...DEFAULTS, ...choices }))
    render(<App />)
    await vi.waitFor(() => expect(screen.queryByText('Printing the village…')).toBeNull())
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
    expect(last).toEqual({ x: 9, y: 8 })
  })

  it('still walks you there with "Just tap", except round Controls, because there is no other way to go', async () => {
    // 1. Set up: sideways in your room, with nothing to walk with
    await sideways({ sideways: { walk: 'tap', size: 'medium' } })
    const { at } = session.getShown()

    // 2. Do one thing: tap round Controls, and then the corner that A and B are in, well away from both
    const after = [screen.getByTestId('round-controls'), screen.getByTestId('quiet')].map(tap)

    // 3. Check: you stood still, and then you walked
    expect(after).toEqual([at, { x: 9, y: 8 }])
  })

  it('is 8 points wide round Controls', async () => {
    // 1. Set up: sideways
    await sideways({})

    // 2. Do one thing: look at how far it goes past the button on every side
    const { inset } = screen.getByTestId('round-controls').style

    // 3. Check
    expect(inset).toBe('-8px')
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
    expect([off, tap(village)]).toEqual([at, { x: 9, y: 8 }])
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

describe('where a page goes', () => {
  it('is the little screen on an ordinary phone, and the whole handheld on the smallest', () => {
    // 1. Set up: an ordinary phone, with the page open
    turnTo(390, 844)
    render(<App />)
    const [, , , ordinary] = place(openThePrinter())

    // 2. Do one thing: the same on a phone 320 by 568
    turnTo(320, 568)
    const [left, , width, smallest] = place(screen.getByRole('dialog'))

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
    const page = openThePrinter()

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

describe('a on a page', () => {
  it('presses what the page is for, but not while a thumb is still tapping through', () => {
    // 1. Set up: the Controls page has just come up, and its button is "Done"
    turnTo(390, 844)
    render(<App />)
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    play(() => {
      game.listen()
      session.open({ kind: 'controls' })
    })
    const pressA = () => fireEvent.pointerDown(screen.getByRole('button', { name: 'A' }))

    // 2. Do one thing: press A at once, and again half a second later
    pressA()
    const early = screen.queryByRole('dialog')
    now += 500
    pressA()

    // 3. Check: only the second one was "Done"
    expect(early).not.toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('while somebody is talking', () => {
  it('controls cannot be pressed, and A goes on', () => {
    // 1. Set up: Bex talking
    turnTo(390, 844)
    render(<App />)
    const button = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Controls' })
    const talking = [button().disabled, screen.queryByRole('button', { name: 'A: go on' }) !== null]

    // 2. Do one thing: hear her out
    play(() => game.listen())

    // 3. Check: Controls was off and A said what it did, and now neither
    expect(talking).toEqual([true, true])
    expect([button().disabled, screen.queryByRole('button', { name: 'A: go on' })]).toEqual([false, null])
  })

  it.each([['upright', 390, 844], ['on its side', 844, 390]])('leaves what to do next until they have finished, with the phone %s', (_, width, height) => {
    // 1. Set up: Bex talking
    turnTo(width, height)
    render(<App />)
    const isShown = () => screen.queryByTestId('action')?.closest('.invisible') === null
    const isShownUnderneath = isShown()

    // 2. Do one thing: hear her out
    play(() => game.listen())

    // 3. Check: nothing under what she says, and then what is next
    expect(isShownUnderneath).toBe(false)
    expect(isShown()).toBe(true)
  })
})

describe('a screen reader', () => {
  it('is told where you are when they have finished talking, and nothing before', () => {
    // 1. Set up: Bex talking
    turnTo(390, 844)
    render(<App />)
    const before = screen.getByTestId('listening').textContent

    // 2. Do one thing: hear her out
    play(() => game.listen())

    // 3. Check: the room, in a place that is read out when it changes, and the picture is only ever the picture
    expect(before).toBe('')
    expect(screen.getByTestId('listening').getAttribute('role')).toBe('status')
    expect(screen.getByTestId('listening').textContent).toContain(session.getShown().around)
    expect(screen.getByRole('img', { name: 'The village' })).toBeDefined()
  })
})

describe('the question about counting', () => {
  it('takes Android’s Back for a no, and the keys under it do nothing', () => {
    // 1. Set up: it is being asked, with nothing else open
    turnTo(390, 844)
    counts.isAsking = true
    render(<App />)
    play(() => game.listen())

    // 2. Do one thing: press X, which would open the notebook, and then Back
    fireEvent.keyDown(document.activeElement!, { key: 'x' })
    const { page } = session.getShown()
    const isHandled = back.press()

    // 3. Check: no notebook, one no, and the app does not go away
    expect(page).toBeNull()
    expect(counts.answerCounts.mock.calls).toEqual([[false]])
    expect(isHandled).toBe(true)
  })

  it('leaves Back to the village when nothing is being asked', () => {
    // 1. Set up: the printer's page is open
    turnTo(390, 844)
    render(<App />)
    openThePrinter()

    // 2. Do one thing: press Back twice
    const pressed: unknown[] = []
    play(() => pressed.push(back.press()))
    play(() => pressed.push(back.press()))

    // 3. Check: the first closed the page, and the second lets the app go away
    expect(pressed).toEqual([true, false])
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('the letters you chose', () => {
  it('are on everything, so a question drawn over the village has them too', () => {
    // 1. Set up: the game is open
    turnTo(390, 844)
    render(<App />)

    // 2. Do one thing: choose the phone's own
    act(() => updatePrefs({ words: 'plain' }))

    // 3. Check: on the page itself, and only there
    expect(document.querySelectorAll('[data-words="plain"]')).toHaveLength(1)
    expect(document.body.dataset.words).toBe('plain')
  })
})
