import { theLight } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LENS_SECONDS } from '@/features/ending/shots'
import { openPage } from '../page'

beforeEach(() => {
  // Nothing is painted here.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const open = () => openPage({ kind: 'ending' })
const dialog = () => screen.getByRole('dialog', { name: 'The light' })
const words = () => screen.getByRole('status').textContent!.replace(/A$/, '')
const touch = () => fireEvent.pointerDown(dialog())
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000))

describe('the light coming back on', () => {
  it('starts without a word, and says the first one by itself', () => {
    // 1. Set up: the last piece has just gone in
    open()
    const atFirst = words()

    // 2. Do one thing: watch the lamp come up
    wait(LENS_SECONDS)

    // 3. Check: nothing was said over it, and now something is
    expect([atFirst, words()]).toEqual(['', theLight[0]!.words])
  })

  it('then waits for you, however long you look', () => {
    // 1. Set up: the first words are up
    open()
    wait(LENS_SECONDS)

    // 2. Do one thing: nothing, for ten minutes
    wait(600)

    // 3. Check: the same words
    expect(words()).toBe(theLight[0]!.words)
  })

  it('says every line once, in order, with a face for whoever says it', () => {
    // 1. Set up: from the start
    open()

    // 2. Do one thing: touch the picture until the words run out
    const said = theLight.map(() => {
      touch()
      return { words: words(), hasFace: dialog().querySelector('img') !== null }
    })

    // 3. Check: all of them, and only people have faces
    expect(said).toEqual(theLight.map(line => ({ words: `${line.who ?? ''}${line.words}`, hasFace: line.who !== null })))
  })

  it('goes on with Enter, Space and Z, and only once for a key held down', () => {
    // 1. Set up: from the start
    open()

    // 2. Do one thing: press each of them, the last one held
    for (const key of ['Enter', ' ', 'z'])
      fireEvent.keyDown(dialog(), { key })
    fireEvent.keyDown(dialog(), { key: 'z', repeat: true })

    // 3. Check: three lines on, not four
    expect(words()).toContain(theLight[2]!.words)
  })

  it('has a way down only at the very end, a moment after the last words', () => {
    // 1. Set up: touched all the way through, and once more by mistake
    const { shown } = open()
    for (let line = 0; line <= theLight.length; line++)
      touch()
    const tooSoon = screen.queryByRole('button')

    // 2. Do one thing: wait a moment, and go down
    wait(2)
    fireEvent.click(screen.getByRole('button', { name: 'Down to the tram' }))

    // 3. Check: there was nothing to press by accident, and now you are back in the village
    expect([tooSoon, shown().page]).toEqual([null, null])
  })

  it.each(['Enter', ' ', 'z'])('takes you down with %j as well, once you have been able to read the last words', (key) => {
    // 1. Set up: all the way to the end by keyboard, and pressing on
    const { shown } = open()
    for (let line = 0; line <= theLight.length + 2; line++)
      fireEvent.keyDown(dialog(), { key })
    const tooSoon = shown().page?.kind
    wait(2)
    const focused = document.activeElement

    // 2. Do one thing: the same key again
    fireEvent.keyDown(focused!, { key })

    // 3. Check: still up while the words were new, then the way down was picked out, and now you are in the village
    expect([tooSoon, focused?.textContent, shown().page]).toEqual(['ending', 'Down to the tram', null])
  })

  it('says what is in every picture for somebody who cannot see it', () => {
    // 1. Set up: from the start
    open()

    // 2. Do one thing: go right through
    const seen = new Set([screen.getByRole('img').getAttribute('aria-label')])
    for (const _ of theLight) {
      touch()
      seen.add(screen.getByRole('img', { name: /light|lit|lamp/ }).getAttribute('aria-label'))
    }

    // 3. Check: the lens, the tower, the village, the boats and the rail
    expect(seen.size).toBe(5)
  })
})
