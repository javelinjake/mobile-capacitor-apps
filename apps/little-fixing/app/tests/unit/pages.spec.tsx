import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SpeechBox } from '@/components/SpeechBox'
import { DEFAULTS, getPrefs, updatePrefs } from '@/lib/prefs'
import { openPage } from './page'

/** Whether the game is an app on a phone, or a page in a browser. */
const phone = vi.hoisted(() => ({ isApp: false }))
vi.mock('@ld/native', async original => ({ ...await original<typeof import('@ld/native')>(), isNativePlatform: () => phone.isApp }))

afterEach(() => {
  cleanup()
  phone.isApp = false
  updatePrefs(DEFAULTS)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const openControls = (shape: 'upright' | 'sideways') => openPage({ kind: 'controls' }, { shape })

describe('the Controls page', () => {
  it('changes only the way up you are holding', () => {
    // 1. Set up: the page, with the phone sideways
    openControls('sideways')

    // 2. Do one thing: choose the joystick
    fireEvent.click(screen.getByRole('radio', { name: 'Joystick' }))

    // 3. Check: sideways changed, upright did not, and it is kept on the phone
    expect([getPrefs().sideways.walk, getPrefs().upright.walk]).toEqual(['joystick', 'arrows'])
    expect(JSON.parse(localStorage.getItem('lf-prefs')!)).toMatchObject({ sideways: { walk: 'joystick' }, upright: { walk: 'arrows' } })
  })

  it('offers how solid the buttons are only when they are see-through', () => {
    // 1. Set up: the page both ways up
    openControls('upright')
    const upright = screen.queryByRole('slider')
    cleanup()

    // 2. Do one thing: turn it, and move the slider
    openControls('sideways')
    fireEvent.change(screen.getByRole('slider'), { target: { value: '45' } })

    // 3. Check: no slider upright, and 45% sideways
    expect(upright).toBeNull()
    expect(getPrefs().solid).toBe(45)
  })

  it('has a switch for tapping the village to walk, sideways, and not when tapping is all you do', () => {
    // 1. Set up: the page upright, and then sideways
    const find = () => screen.queryByRole<HTMLInputElement>('switch', { name: 'Tap the village to walk' })
    openControls('upright')
    const upright = find()
    cleanup()
    openControls('sideways')

    // 2. Do one thing: switch it off, and then choose "Just tap"
    fireEvent.click(find()!)
    const off = { isOn: find()!.checked, isGrey: find()!.disabled, isKept: getPrefs().tapsToWalk }
    fireEvent.click(screen.getByRole('radio', { name: 'Just tap' }))

    // 3. Check: not there upright, off and kept sideways, and then on and grey, because there is no other way to walk
    expect(upright).toBeNull()
    expect(off).toEqual({ isOn: false, isGrey: false, isKept: false })
    expect([find()!.checked, find()!.disabled]).toEqual([true, true])
  })

  it('offers which way up only where the phone will listen', () => {
    // 1. Set up: the page in a browser, which does not let a page choose
    openControls('upright')
    const inBrowser = screen.queryByText('Which way up')
    cleanup()

    // 2. Do one thing: open it in the app on a phone, and choose sideways
    phone.isApp = true
    vi.stubGlobal('screen', { width: 390, height: 844 })
    openControls('upright')
    fireEvent.click(within(screen.getByRole('group', { name: 'Which way up' })).getAllByRole('radio')[2]!)

    // 3. Check: not offered, then offered and kept
    expect(inBrowser).toBeNull()
    expect(getPrefs().wayUp).toBe('landscape')
  })

  it('swaps A and B to the other hand, and back', () => {
    // 1. Set up: A and B on the right
    openControls('upright')

    // 2. Do one thing: swap
    fireEvent.click(screen.getByRole('button', { name: 'A and B on the right. Swap' }))

    // 3. Check: swapped, and the button now says so
    expect(getPrefs().isSwapped).toBe(true)
    expect(screen.getByRole('button', { name: 'A and B on the left. Swap' })).toBeTruthy()
  })
})

describe('someone talking', () => {
  it('goes on when you touch the words', () => {
    // 1. Set up: a line on screen
    const onNext = vi.fn()
    render(<SpeechBox line={{ who: 'Bex', words: 'Morning!' }} style={{}} onNext={onNext} onHeight={() => {}} />)

    // 2. Do one thing: touch it
    fireEvent.pointerDown(screen.getByText(/Morning!/))

    // 3. Check: on to the next line, once
    expect(onNext).toHaveBeenCalledTimes(1)
  })

  it('says how tall the words are, so that the picture can keep clear of them', () => {
    // 1. Set up: a long line that takes 168 points
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(168)
    const heights: number[] = []
    const box = (line: { who: 'Dev', words: string } | null) => <SpeechBox line={line} style={{}} onNext={() => {}} onHeight={height => void heights.push(height)} />
    const { rerender } = render(box({ who: 'Dev', words: 'It got as far as the front door.' }))

    // 2. Do one thing: Dev stops talking
    rerender(box(null))

    // 3. Check: as tall as it was, and then nothing at all
    expect(heights).toEqual([168, 0])
  })
})
