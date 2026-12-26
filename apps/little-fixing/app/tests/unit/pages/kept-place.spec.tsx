import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { LAYER } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MatPage } from '@/components/MatPage'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { openPage } from '../page'

/** Every page with a mat keeps the place of whoever is not using a finger, because `MatPage` does it for all of them. */

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const PLASTIC = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }
const FLAP = 'letterbox-flap'
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const nowOn = () => document.activeElement
/** A little at a time, so that the page is drawn again as things happen, as it would be. */
function wait(ms: number) {
  for (let gone = 0; gone < ms; gone += 100)
    act(() => vi.advanceTimersByTime(100))
}
const open = (page: AppPage, save: Partial<Save>) => openPage(page, { save: { spools: PLASTIC, ...save } })

describe('the keyboard’s place on a page', () => {
  it.each([
    { how: 'the space bar', key: ' ' },
    { how: 'Enter', key: 'Enter' },
  ])('goes on to “Carry on” when the line has gone down, and still leaning on $how does not press it', ({ key }) => {
    // 1. Set up: at the bed on the second day, on the button you hold
    open({ kind: 'printer', printer: 'printer-1', item: FLAP, plastic: 'PETG' }, { day: 2, asked: [FLAP], measured: [FLAP], skills: { layer: 1 } })
    fireEvent.click(button(/^Print it/))
    wait(500)
    button('Hold to lower').focus()

    // 2. Do one thing: hold it down from one end of the line to the other, and go on holding
    fireEvent.keyDown(nowOn()!, { key })
    wait(LAYER.lasts + 500)
    const carryOn = button('Carry on')
    const isOnIt = nowOn() === carryOn
    const isStillHolding = fireEvent.keyDown(carryOn, { key, repeat: true })
    fireEvent.keyUp(carryOn, { key })
    const isPressed = fireEvent.keyDown(carryOn, { key })

    // 3. Check: you are on it, the button never hears about the key you had not let go of, and it hears the next press
    expect([isOnIt, isStillHolding, isPressed]).toEqual([true, false, true])
  })

  it('goes to the page when a test ring crosses off the gap you are on, so there is nothing to print another for', () => {
    // 1. Set up: at how much room to leave, on the button for a ring
    open({ kind: 'bench', part: 'hatch-catch', skill: 'fit' }, { asked: ['hatch-catch'], skills: { fit: 2 } })
    button('Test ring').focus()

    // 2. Do one thing: print one with no room at all
    fireEvent.click(nowOn()!)

    // 3. Check: the button cannot be pressed, and you are not lost at the top of the browser
    expect((button('Test ring') as HTMLButtonElement).disabled).toBe(true)
    expect(nowOn()).toBe(screen.getByRole('dialog'))
  })

  it('stays where you put it while nothing has gone', () => {
    // 1. Set up: the same page, on “Not now”
    open({ kind: 'bench', part: 'hatch-catch', skill: 'fit' }, { asked: ['hatch-catch'], skills: { fit: 2 } })
    button('Not now').focus()

    // 2. Do one thing: have the page drawn again, by choosing another gap
    fireEvent.click(screen.getAllByRole('radio')[2]!)

    // 3. Check: still on it
    expect(nowOn()).toBe(button('Not now'))
  })

  it('goes back to whatever opened the page when it closes, even when there is only one button on it', () => {
    // 1. Set up: a button that opens a page with one button at the foot
    function Opener() {
      const [isOpen, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Look closer</button>
          {isOpen
            ? <MatPage title="A page" picture={null} saying="" longest="" style={{}} isCalm onClose={() => setOpen(false)} foot={<button type="button" onClick={() => setOpen(false)}>Done</button>} />
            : null}
        </>
      )
    }
    render(<Opener />)
    button('Look closer').focus()

    // 2. Do one thing: open it, and then close it
    fireEvent.click(button('Look closer'))
    const whileOpen = nowOn()
    const page = screen.getByRole('dialog')
    fireEvent.click(button('Done'))

    // 3. Check: on the page while it was open, and back where you were
    expect(whileOpen).toBe(page)
    expect(nowOn()).toBe(button('Look closer'))
  })
})
