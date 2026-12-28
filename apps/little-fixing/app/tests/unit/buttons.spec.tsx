import type { Direction } from '@ld/little-fixing-core'
import type { Walk } from '@/lib/prefs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFingers } from '@/features/buttons/fingers'
import { Pair } from '@/features/buttons/Pair'
import { useKeys } from '@/features/buttons/use-keys'
import { WalkPad } from '@/features/buttons/WalkPad'
import { haptics } from '@/lib/feedback'
import { FingerEvent } from './finger-event'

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

  it('makes no tick for a thumb that rests in the middle of the arrows, nor when it sets off from there', () => {
    // 1. Set up: a phone that counts its ticks
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    const { held } = pad('arrows', true)

    // 2. Do one thing: come down between the four arrows, and slide out on to the left one
    const middle = screen.getByTestId('middle')
    fireEvent.pointerDown(middle, thumb(181, 181))
    fireEvent.pointerMove(middle, thumb(120, 181))

    // 3. Check: walking left, and no tick
    expect(held.at(-1)).toBe('left')
    expect(tick).not.toHaveBeenCalled()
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

/** A page with a button on it, with the arrows and A beside it, as they are upright. */
function pageWithTwoThumbs() {
  const onPrint = vi.fn()
  function Page() {
    return (
      <main {...useFingers()}>
        <button type="button" onClick={onPrint}>Print it</button>
        <WalkPad walk="arrows" isGlass={false} hold={() => {}} />
        <Pair isSwapped={false} isGlass={false} hint={null} onA={() => {}} onB={() => {}} />
      </main>
    )
  }
  render(<Page />)
  return { onPrint }
}

describe('a second thumb', () => {
  it('can press a button on a page while the first holds an arrow', () => {
    // 1. Set up: a page with a button on it, and A beside it
    const onPrint = vi.fn()
    const onA = vi.fn()
    function Page() {
      return (
        <main {...useFingers()}>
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

  it('presses with the first finger too, when the second lands before it lifts', () => {
    // 1. Set up: a page with one button, and an arrow pad beside it
    const { onPrint } = pageWithTwoThumbs()
    const print = screen.getByRole('button', { name: 'Print it' })
    const up = screen.getByRole('button', { name: 'Walk up' })

    // 2. Do one thing: a finger on the button, another on the arrow, and then the first one lifts
    fireEvent.pointerDown(print, { ...thumb(150, 150, 1), isPrimary: true })
    fireEvent.pointerDown(up, { ...thumb(181, 120, 2), isPrimary: false })
    fireEvent.pointerUp(print, { ...thumb(151, 150, 1), isPrimary: true })

    // 3. Check: pressed, once
    expect(onPrint).toHaveBeenCalledTimes(1)
  })

  it('does not press what it was only swiping over', () => {
    // 1. Set up: the same page, with a thumb already on the arrow
    const { onPrint } = pageWithTwoThumbs()
    const print = screen.getByRole('button', { name: 'Print it' })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Walk up' }), { ...thumb(181, 120, 1), isPrimary: true })

    // 2. Do one thing: come down on the button, move 30 points up it, and lift
    fireEvent.pointerDown(print, { ...thumb(150, 150, 2), isPrimary: false })
    fireEvent.pointerUp(print, { ...thumb(150, 120, 2), isPrimary: false })

    // 3. Check: nothing was pressed
    expect(onPrint).not.toHaveBeenCalled()
  })

  it('can press a button straight after dragging something, when the browser makes no click, and never presses it twice', () => {
    // 1. Set up: the same page, and a finger that has just dragged something across it
    const { onPrint } = pageWithTwoThumbs()
    const print = screen.getByRole('button', { name: 'Print it' })
    const page = screen.getByRole('main')
    fireEvent.pointerDown(page, { ...thumb(40, 40), isPrimary: true })
    fireEvent.pointerUp(page, { ...thumb(90, 60), isPrimary: true })

    // 2. Do one thing: tap the button, with nothing from the browser, and then have its click come after all
    fireEvent.pointerDown(print, { ...thumb(150, 150), isPrimary: true })
    fireEvent.pointerUp(print, { ...thumb(150, 150), isPrimary: true })
    const byItself = onPrint.mock.calls.length
    fireEvent.click(print, { detail: 1 })

    // 3. Check: pressed at once, and only once
    expect([byItself, onPrint.mock.calls.length]).toEqual([1, 1])
  })

  it('never lets the click of one tap press a second thing', () => {
    // 1. Set up: the same page, and a tap that came down on A
    const { onPrint } = pageWithTwoThumbs()
    const print = screen.getByRole('button', { name: 'Print it' })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'A' }), { ...thumb(150, 150), isPrimary: true })

    // 2. Do one thing: the browser clicks what is under the finger by then, and later a real tap comes, and a keyboard
    fireEvent.click(print, { detail: 1 })
    const afterGhost = onPrint.mock.calls.length
    fireEvent.pointerDown(print, { ...thumb(150, 150), isPrimary: true })
    fireEvent.click(print, { detail: 1 })
    fireEvent.click(print, { detail: 0 })

    // 3. Check: the left-over click did nothing, and the real ones each pressed
    expect([afterGhost, onPrint.mock.calls.length]).toEqual([0, 2])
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

  it('work from a keyboard while a page is open, and the arrows are left to the page', () => {
    // 1. Set up: an open page with the focus on it
    const session = { hold: vi.fn(), pressA: vi.fn(), pressB: vi.fn() }
    function Page() {
      useKeys(session)
      return <section role="dialog"><button type="button">Stay here</button></section>
    }
    render(<Page />)
    const button = screen.getByRole('button', { name: 'Stay here' })

    // 2. Do one thing: press Z, X, an arrow, Enter and Escape
    for (const key of ['z', 'x', 'ArrowDown', 'Enter', 'Escape'])
      fireEvent.keyDown(button, { key })

    // 3. Check: one A, one B, and nothing walked
    expect([session.pressA.mock.calls.length, session.pressB.mock.calls.length, session.hold.mock.calls.length]).toEqual([1, 1, 0])
  })
})
