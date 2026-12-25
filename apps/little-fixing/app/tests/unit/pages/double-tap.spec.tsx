import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import type { Session } from '@/game/session'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFingers } from '@/features/buttons/fingers'
import { useShown } from '@/game/game'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { OpenPage } from '../open-page'
import { gameWith } from '../page'

/** The test page has no pointer events of its own: a mouse event that also says when the finger landed. */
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

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Sideways, as the app has it: A opens the page as the thumb lands, and is gone while the page is there. */
function Sideways({ session, opens }: { session: Session, opens: AppPage }) {
  const { page } = useShown(session)
  return (
    <main {...useFingers()}>
      {page
        ? <OpenPage session={session} shape="sideways" />
        : <button type="button" data-haptics="none" onPointerDown={() => session.open(opens)}>A</button>}
    </main>
  )
}

function sidewaysAt(opens: AppPage, save: Partial<Save>) {
  const session = gameWith(save)
  render(<Sideways session={session} opens={opens} />)
  return { saveNow: () => session.getShown().save }
}

/** One tap in the same place every time, this many milliseconds in. */
function tap(name: string | RegExp, at: number) {
  const button = screen.getByRole('button', { name })
  const where = { clientX: 700, clientY: 340, at } as PointerEventInit
  fireEvent.pointerDown(button, where)
  fireEvent.pointerUp(button, where)
  if (button.isConnected)
    fireEvent.click(button, { detail: 1 })
}

const STREET: Save['open'] = ['home', 'street']

describe('a double tap', () => {
  it('on A never presses the page that A opened', () => {
    // 1. Set up: £900, and A in front of the garage that is for sale
    const { saveNow } = sidewaysAt({ kind: 'place', place: 'garage' }, { cash: 900, day: 6, open: STREET })
    tap('A', 1000)

    // 2. Do one thing: the second half of the double tap, which lands on the button that buys it
    tap(/^Buy|^Yes/, 1150)
    const straightAway = saveNow().place

    // 3. Check: still in the box room with your money, until you have stopped to read it and pressed again
    expect([straightAway, saveNow().cash]).toEqual(['box-room', 900])
    tap(/^Buy|^Yes/, 1700)
    expect(saveNow().place).toBe('garage')
  })

  it('goes on doing nothing while you keep tapping', () => {
    // 1. Set up: the same garage, and A pressed
    const { saveNow } = sidewaysAt({ kind: 'place', place: 'garage' }, { cash: 900, day: 6, open: STREET })
    tap('A', 1000)

    // 2. Do one thing: five more taps, each a fifth of a second after the last
    for (let tapped = 1; tapped <= 5; tapped++)
      tap(/^Buy|^Yes/, 1000 + tapped * 200)

    // 3. Check: a whole second later, nothing has been bought
    expect([saveNow().place, saveNow().cash]).toEqual(['box-room', 900])
  })

  it('on “Who’s next?” does not answer the next person before they have been read', () => {
    // 1. Set up: a Saturday on the stall, and the first person told whose it was
    const pegs = { day: 3, plastic: 'PETG', pieces: 1 } as const
    sidewaysAt({ kind: 'stall' }, { day: 6, minute: 19 * 60 + 30, fitted: { 'stall-pegs': pegs, 'vent-clips': pegs }, stock: { 'vent-clips': 10 } })
    tap('A', 1000)
    tap('Tell them whose it was', 3000)

    // 2. Do one thing: tap “Who’s next?” twice
    tap('Who’s next?', 5000)
    tap('Tell them whose it was', 5150)

    // 3. Check: the second person is still waiting for an answer
    screen.getByText(/^2 of \d$/)
    screen.getByRole('button', { name: 'Tell them whose it was' })
  })

  it('on “Write it down” writes one size, and is not taken for a guess at the next', () => {
    // 1. Set up: the callipers touching both sides of the lever, the first of its two sizes
    updatePrefs({ isSteady: true })
    sidewaysAt({ kind: 'measure', part: 'tram-lever' }, { asked: ['tram-lever'] })
    tap('A', 1000)
    const slider = screen.getByRole<HTMLInputElement>('slider')
    fireEvent.change(slider, { target: { value: slider.value === '0' ? '100' : '0' } })

    // 2. Do one thing: write it down with a double tap
    tap('Write it down', 3000)
    tap('Write it down', 3150)

    // 3. Check: told what comes next, not told off
    expect(screen.getByRole('status').textContent).toBe('Good. Now front to back. Slide the jaws in until they touch.')
  })

  it('on a button that stays where it is counts twice', () => {
    // 1. Set up: Pat’s counter, with money for plenty of plastic
    const { saveNow } = sidewaysAt({ kind: 'counter', seller: 'Pat' }, { cash: 900, day: 6, open: STREET, spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 } })
    tap('A', 1000)
    tap(/PLA/, 3000)
    const once = saveNow().spools.PLA

    // 2. Do one thing: the same button again, straight after
    tap(/PLA/, 3150)

    // 3. Check: two spools, because two were pressed for
    expect([once > 0, saveNow().spools.PLA]).toEqual([true, once * 2])
  })
})
