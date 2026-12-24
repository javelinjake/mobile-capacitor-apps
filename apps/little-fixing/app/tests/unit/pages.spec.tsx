import { gateIsOpen, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ControlsPanel } from '@/features/panels/ControlsPanel'
import { EndPanel } from '@/features/panels/EndPanel'
import { PlasticPanel } from '@/features/panels/PlasticPanel'
import { SpeechBox } from '@/features/panels/SpeechBox'
import { DEFAULTS, getPrefs, updatePrefs, usePrefs } from '@/lib/prefs'
import { atTheGateWithTheHandle, HIGH_STREET, newGame } from './play'

afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
})

function Controls({ shape, canLock = false }: { shape: 'upright' | 'sideways', canLock?: boolean }) {
  return <ControlsPanel prefs={usePrefs()} shape={shape} canLock={canLock} style={{}} onClose={() => {}} />
}

describe('the Controls page', () => {
  it('changes only the way up you are holding', () => {
    // 1. Set up: the page, with the phone sideways
    render(<Controls shape="sideways" />)

    // 2. Do one thing: choose the joystick
    fireEvent.click(screen.getByRole('radio', { name: 'Joystick' }))

    // 3. Check: sideways changed, upright did not, and it is kept on the phone
    expect([getPrefs().sideways.walk, getPrefs().upright.walk]).toEqual(['joystick', 'arrows'])
    expect(JSON.parse(localStorage.getItem('lf-prefs')!)).toMatchObject({ sideways: { walk: 'joystick' }, upright: { walk: 'arrows' } })
  })

  it('offers how solid the buttons are only when they are see-through', () => {
    // 1. Set up: the page both ways up
    const { rerender } = render(<Controls shape="upright" />)
    const upright = screen.queryByRole('slider')

    // 2. Do one thing: turn it, and move the slider
    rerender(<Controls shape="sideways" />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '45' } })

    // 3. Check: no slider upright, and 45% sideways
    expect(upright).toBeNull()
    expect(getPrefs().solid).toBe(45)
  })

  it('offers which way up only where the phone will listen', () => {
    // 1. Set up: the page in a browser, which does not let a page choose
    const { rerender } = render(<Controls shape="upright" />)
    const inBrowser = screen.queryByText('Which way up')

    // 2. Do one thing: open it in the app on a phone, and choose sideways
    rerender(<Controls shape="upright" canLock />)
    fireEvent.click(within(screen.getByRole('group', { name: 'Which way up' })).getAllByRole('radio')[2]!)

    // 3. Check: not offered, then offered and kept
    expect(inBrowser).toBeNull()
    expect(getPrefs().wayUp).toBe('landscape')
  })

  it('swaps A and B to the other hand, and back', () => {
    // 1. Set up: A and B on the right
    render(<Controls shape="upright" />)

    // 2. Do one thing: swap
    fireEvent.click(screen.getByRole('button', { name: 'A and B on the right. Swap' }))

    // 3. Check: swapped, and the button now says so
    expect(getPrefs().isSwapped).toBe(true)
    expect(screen.getByRole('button', { name: 'A and B on the left. Swap' })).toBeTruthy()
  })
})

describe('choosing a plastic', () => {
  it('prints nothing until you have chosen, and never one you have none of', () => {
    // 1. Set up: the page on the first morning
    const onChoose = vi.fn()
    render(<PlasticPanel village={village} save={newGame().shown().save} style={{}} onChoose={onChoose} onClose={() => {}} />)
    const print = screen.getByRole<HTMLButtonElement>('button', { name: 'Print it' })
    const before = print.disabled

    // 2. Do one thing: choose PETG and print
    fireEvent.click(screen.getByRole('radio', { name: /PETG/ }))
    fireEvent.click(print)

    // 3. Check: the button waited, PETG was printed, and Nylon cannot be picked
    expect(before).toBe(true)
    expect(onChoose.mock.calls).toEqual([['PETG']])
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /Nylon/ }).disabled).toBe(true)
  })
})

describe('someone talking', () => {
  it('goes on when you touch the words', () => {
    // 1. Set up: a line on screen
    const onNext = vi.fn()
    render(<SpeechBox line={{ who: 'Bex', words: 'Morning!' }} style={{}} onNext={onNext} />)

    // 2. Do one thing: touch it
    fireEvent.pointerDown(screen.getByText(/Morning!/))

    // 3. Check: on to the next line, once
    expect(onNext).toHaveBeenCalledTimes(1)
  })
})

describe('the card at the end of the lane', () => {
  it('asks before it throws your morning away', () => {
    // 1. Set up: a real game, out on the high street
    const { session, pass, listen, goTo } = atTheGateWithTheHandle()
    session.pressA()
    pass(1)
    listen()
    goTo(HIGH_STREET)
    function Card() {
      const shown = useSyncExternalStore(session.subscribe, session.getShown)
      return shown.isOut ? <EndPanel style={{}} isAsking={shown.isAskingAgain} onStay={session.stayHere} onAsk={session.askAgain} onCancel={session.goBack} onAgain={session.startAgain} /> : null
    }
    render(<Card />)

    // 2. Do one thing: start again, and say yes
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }))
    const { save: whileAsking } = session.getShown()
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Start again?' })).getByRole('button', { name: 'Start again' }))

    // 3. Check: the gate was still open while it asked, and only the yes shut it
    expect([gateIsOpen(whileAsking), gateIsOpen(session.getShown().save)]).toEqual([true, false])
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
