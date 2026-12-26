import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFingers } from '@/features/buttons/fingers'

/** The test page has no pointer events of its own: a mouse event that also says when the finger did it. */
class FingerEvent extends MouseEvent {
  readonly pointerId = 1
  readonly isPrimary = true
  readonly at: number
  constructor(type: string, options: MouseEventInit & { at?: number } = {}) {
    super(type, options)
    this.at = options.at ?? 0
  }

  get timeStamp() { return this.at }
}

beforeEach(() => void vi.stubGlobal('PointerEvent', FingerEvent))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** A mat to drag things about on, with a button under it. */
function Mat({ onTurn }: { onTurn: () => void }) {
  return (
    <main {...useFingers()}>
      <div data-testid="mat" data-haptics="none" />
      <button type="button" onClick={onTurn}>Turn it</button>
    </main>
  )
}

function mat() {
  const onTurn = vi.fn()
  render(<Mat onTurn={onTurn} />)
  const finger = (y: number, at: number) => ({ clientX: 100, clientY: y, at }) as PointerEventInit
  return {
    onTurn,
    /** Down, across the mat, and off it. The browser either leaves it to the page or takes it for scrolling. */
    flick(ends: 'pointerUp' | 'pointerCancel') {
      fireEvent.pointerDown(screen.getByTestId('mat'), finger(20, 1000))
      fireEvent[ends](screen.getByTestId('mat'), finger(220, 1150))
    },
    tap(at: number, hasClick: boolean) {
      const button = screen.getByRole('button', { name: 'Turn it' })
      fireEvent.pointerDown(button, finger(400, at))
      fireEvent.pointerUp(button, finger(400, at + 60))
      if (hasClick)
        fireEvent.click(button, { detail: 1 })
    },
  }
}

describe('a press straight after a flick', () => {
  it('counts, though the browser takes it for somebody stopping a page that slides', () => {
    // 1. Set up: a gear flicked onto its peg
    const { onTurn, flick, tap } = mat()
    flick('pointerUp')

    // 2. Do one thing: press the button before the browser has got over it, so that it sends no click
    tap(1400, false)

    // 3. Check: pressed
    expect(onTurn).toHaveBeenCalledTimes(1)
  })

  it('counts once from a browser that does send the click, however soon it is', () => {
    // 1. Set up: a flick, in a browser that thinks nothing of it
    const { onTurn, flick, tap } = mat()
    flick('pointerUp')

    // 2. Do one thing: press the button at once, and again when it is long over
    tap(1300, true)
    tap(5000, true)

    // 3. Check: twice for two presses
    expect(onTurn).toHaveBeenCalledTimes(2)
  })

  it('is left to the browser when the page really was sliding', () => {
    // 1. Set up: a list pushed up with a thumb, which the browser takes over to scroll it
    const { onTurn, flick, tap } = mat()
    flick('pointerCancel')

    // 2. Do one thing: put a finger down to stop it, which happens to be on a button
    tap(1400, false)

    // 3. Check: it stopped the page, and pressed nothing
    expect(onTurn).not.toHaveBeenCalled()
  })
})
