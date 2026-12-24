import type { Direction } from '@ld/little-fixing-core'
import type { Walk } from '@/lib/prefs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Pair } from '@/features/buttons/Pair'
import { useSecondThumb } from '@/features/buttons/second-thumb'
import { useKeys } from '@/features/buttons/use-keys'
import { WalkPad } from '@/features/buttons/WalkPad'

/** The test page has no pointer events of its own: a mouse event that also says which finger it is. */
class FingerEvent extends MouseEvent {
  readonly pointerId: number
  readonly isPrimary: boolean
  constructor(type: string, options: PointerEventInit = {}) {
    super(type, options)
    this.pointerId = options.pointerId ?? 0
    this.isPrimary = options.isPrimary ?? true
  }
}

/** The pad drawn on a page 162 points across, with its top left at 100, 100. */
beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(162)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(162)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 162, 162))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function pad(walk: Exclude<Walk, 'tap'>, isGlass = false) {
  const held: (Direction | null)[] = []
  const onTap = vi.fn()
  const view = render(<WalkPad walk={walk} isGlass={isGlass} hold={(_, direction) => held.push(direction)} onTap={onTap} />)
  return { held, onTap, ...view }
}
const thumb = (x: number, y: number, pointerId = 1) => ({ clientX: x, clientY: y, pointerId })

describe('walking with a thumb', () => {
  it('slides from one arrow to the next without lifting', () => {
    // 1. Set up: a thumb on the up arrow
    const { held } = pad('arrows')
    const up = screen.getByRole('button', { name: 'Walk up' })
    fireEvent.pointerDown(up, thumb(181, 120))

    // 2. Do one thing: slide to the right arrow, then lift
    fireEvent.pointerMove(up, thumb(240, 181))
    fireEvent.pointerUp(up, thumb(240, 181))

    // 3. Check: up, right, then nothing held
    expect(held).toEqual(['up', 'right', null])
  })

  it('ignores a second finger on the same pad', () => {
    // 1. Set up: the first thumb is walking left
    const { held } = pad('arrows')
    const left = screen.getByRole('button', { name: 'Walk left' })
    fireEvent.pointerDown(left, thumb(120, 181))

    // 2. Do one thing: another finger lands on it and lifts
    fireEvent.pointerDown(left, thumb(240, 181, 2))
    fireEvent.pointerUp(left, thumb(240, 181, 2))

    // 3. Check: still walking left
    expect(held).toEqual(['left'])
  })

  it('walks nowhere until the joystick has left the middle', () => {
    // 1. Set up: a thumb resting on the middle of the joystick
    const { held } = pad('joystick')
    const stick = screen.getByTestId('joystick')
    fireEvent.pointerDown(stick, thumb(181, 181))
    fireEvent.pointerMove(stick, thumb(189, 181))
    const resting = [...held]

    // 2. Do one thing: lean it down
    fireEvent.pointerMove(stick, thumb(185, 215))

    // 3. Check: nothing, then down
    expect([resting, held]).toEqual([[], ['down']])
  })

  it('measures from wherever the thumb came down, when it follows the thumb', () => {
    // 1. Set up: a thumb down near the pad’s left edge
    const { held } = pad('follow')
    const zone = screen.getByTestId('follow')
    fireEvent.pointerDown(zone, thumb(110, 181))

    // 2. Do one thing: move it a little to the right, still left of the middle
    fireEvent.pointerMove(zone, thumb(140, 181))

    // 3. Check: right, because that is the way it moved
    expect(held).toEqual(['right'])
  })

  it('lets a still tap through to the village behind it', () => {
    // 1. Set up: the see-through zone that lies over the village
    const { held, onTap } = pad('follow', true)
    const zone = screen.getByTestId('follow')

    // 2. Do one thing: tap it without moving, then drag on it
    fireEvent.pointerDown(zone, thumb(150, 150))
    fireEvent.pointerUp(zone, thumb(151, 150))
    fireEvent.pointerDown(zone, thumb(150, 150))
    fireEvent.pointerMove(zone, thumb(190, 150))
    fireEvent.pointerUp(zone, thumb(190, 150))

    // 3. Check: the tap went through once, and only the drag walked
    expect(onTap.mock.calls).toEqual([[151, 150]])
    expect(held).toEqual(['right', null])
  })

  it('gives a still tap to nobody when the pad is on the handheld, with no village behind it', () => {
    // 1. Set up: the same zone, upright
    const { held, onTap } = pad('follow')
    const zone = screen.getByTestId('follow')

    // 2. Do one thing: tap it without moving
    fireEvent.pointerDown(zone, thumb(150, 150))
    fireEvent.pointerUp(zone, thumb(151, 150))

    // 3. Check: nothing walked and nothing was tapped
    expect(onTap).not.toHaveBeenCalled()
    expect(held.filter(Boolean)).toEqual([])
  })

  it('starts from the middle of the arrows as well', () => {
    // 1. Set up: a thumb down between the four arrows
    const { held } = pad('arrows', true)
    const middle = screen.getByTestId('middle')
    fireEvent.pointerDown(middle, thumb(181, 181))
    const resting = held.filter(Boolean)

    // 2. Do one thing: slide out onto the left arrow
    fireEvent.pointerMove(middle, thumb(120, 181))

    // 3. Check: nothing, then left
    expect(resting).toEqual([])
    expect(held.at(-1)).toBe('left')
  })

  it('lets go when the pad is taken away under your thumb', () => {
    // 1. Set up: walking up
    const { held, unmount } = pad('arrows')
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Walk up' }), thumb(181, 120))

    // 2. Do one thing: turn the phone, which takes this pad away
    unmount()

    // 3. Check: nothing is held
    expect(held.at(-1)).toBeNull()
  })
})

describe('a second thumb', () => {
  it('can press a button on a page while the first holds an arrow', () => {
    // 1. Set up: a page with a button on it, and A beside it
    const onPrint = vi.fn()
    const onA = vi.fn()
    function Page() {
      return (
        <main {...useSecondThumb()}>
          <button type="button" onClick={onPrint}>Print it</button>
          <Pair isSwapped={false} isGlass={false} hint={null} onA={onA} onB={() => {}} />
        </main>
      )
    }
    render(<Page />)
    const print = screen.getByRole('button', { name: 'Print it' })
    const a = screen.getByRole('button', { name: 'A' })

    // 2. Do one thing: press each with the first finger, and then with a second, which gets no click from the browser
    for (const button of [print, a]) {
      for (const isPrimary of [true, false]) {
        fireEvent.pointerDown(button, { ...thumb(150, 150, isPrimary ? 1 : 2), isPrimary })
        fireEvent.pointerUp(button, { ...thumb(150, 150, isPrimary ? 1 : 2), isPrimary })
      }
    }

    // 3. Check: the page’s button took the second thumb, once, and A took each thumb once as it landed
    expect(onPrint).toHaveBeenCalledTimes(1)
    expect(onA).toHaveBeenCalledTimes(2)
  })

  it('does not press a button it slid off', () => {
    // 1. Set up: two buttons on a page
    const pressed = vi.fn()
    function Page() {
      return (
        <main {...useSecondThumb()}>
          <button type="button" onClick={pressed}>Not now</button>
          <button type="button" onClick={pressed}>Print it</button>
        </main>
      )
    }
    render(<Page />)

    // 2. Do one thing: land on one and lift on the other
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Not now' }), { ...thumb(150, 150, 2), isPrimary: false })
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Print it' }), { ...thumb(190, 150, 2), isPrimary: false })

    // 3. Check: neither
    expect(pressed).not.toHaveBeenCalled()
  })
})

describe('a and B', () => {
  it('work the moment the thumb lands, and only once', () => {
    // 1. Set up: both buttons
    const onA = vi.fn()
    const onB = vi.fn()
    render(<Pair isSwapped={false} isGlass={false} hint="Pick it up" onA={onA} onB={onB} />)
    const a = screen.getByRole('button', { name: 'A: Pick it up' })

    // 2. Do one thing: put a thumb down on A
    fireEvent.pointerDown(a)
    const landed = onA.mock.calls.length
    fireEvent.click(a, { detail: 1 })

    // 3. Check: once, before it lifted, and not again after
    expect([landed, onA.mock.calls.length, onB.mock.calls.length]).toEqual([1, 1, 0])
  })

  it('work from a keyboard too', () => {
    // 1. Set up: a page listening for keys
    const session = { hold: vi.fn(), pressA: vi.fn(), pressB: vi.fn() }
    function Page() {
      useKeys(session)
      return null
    }
    render(<Page />)

    // 2. Do one thing: hold an arrow, which repeats, then press Z and X
    fireEvent.keyDown(window, { key: 'ArrowUp' })
    fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true })
    fireEvent.keyUp(window, { key: 'ArrowUp' })
    fireEvent.keyDown(window, { key: 'z' })
    fireEvent.keyDown(window, { key: 'x' })

    // 3. Check: one hold, one letting go, one A, one B
    expect(session.hold.mock.calls).toEqual([['key arrowup', 'up'], ['key arrowup', null]])
    expect([session.pressA.mock.calls.length, session.pressB.mock.calls.length]).toEqual([1, 1])
  })
})
