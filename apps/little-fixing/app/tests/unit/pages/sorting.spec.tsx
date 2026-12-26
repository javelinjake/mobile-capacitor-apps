import type { Save, Tub } from '@ld/little-fixing-core'
import { bitWords, onTheBelt, tubNames, TUBS, woundSaying } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { layoutFor } from '@/features/sorting/layout'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { gameWith, openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  updatePrefs(DEFAULTS)
})

const withBits = (bits: number, more: Partial<Save> = {}): Partial<Save> => ({ day: 9, beach: { day: 8, taken: [], bits }, seen: ['first-beach-spool'], ...more })
/** The page, and the ten that are on the belt. */
function openBelt(save = withBits(13)) {
  const ten = onTheBelt(gameWith(save).getShown().save)
  return { ...openPage({ kind: 'sorting' }, { save }), ten }
}
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const intoThe = (tub: Tub) => press(tubNames[tub])
const wrongFor = (tub: Tub) => TUBS.find(other => other !== tub)!
const soFar = () => screen.getByRole('img', { name: /of ten sorted/ }).getAttribute('aria-label')
const saying = () => screen.getByRole('status').textContent
const theBit = () => screen.getByRole('button', { name: /^Turn (over|it back)[. ](?!$)/ })
/** Long enough for any spool to go round. */
function wait() {
  for (let turn = 0; turn < 40; turn++)
    act(() => void vi.advanceTimersByTime(400))
}

describe('the sorting page', () => {
  it('shows what is on the belt, and says what it is when you turn it over', () => {
    // 1. Set up: thirteen bits off the beach
    const { ten } = openBelt()
    const before = saying()

    // 2. Do one thing: turn the first one over, with the button
    press('Turn it over')

    // 3. Check: what it looked like, and then what its mark says, and nothing is in a tub
    expect(before).toContain('Turn it over.')
    expect(saying()).toBe(bitWords[ten[0]!.id]!.turned)
    screen.getByRole('button', { name: 'Turn it back' })
    expect(soFar()).toBe('0 of ten sorted, and 0 of them in the right tub')
  })

  it('takes a bit when you press a tub, and tells you when it was not that', () => {
    // 1. Set up: the belt, with the first in the right tub
    const { ten } = openBelt()
    intoThe(ten[0]!.tub)
    const first = soFar()

    // 2. Do one thing: put the second one in the wrong tub
    intoThe(wrongFor(ten[1]!.tub))

    // 3. Check: both are in, one of them right, and it says what the second one was
    expect(first).toBe('1 of ten sorted, and 1 of them in the right tub')
    expect(soFar()).toBe('2 of ten sorted, and 1 of them in the right tub')
    expect(saying()).toContain('though')
  })

  it('works with the arrows: left, down and right for the tubs, and up to turn it over', () => {
    // 1. Set up: the belt, and the arrow for each tub
    const { ten } = openBelt()
    const arrow = { 'tops': 'ArrowLeft', 'rope': 'ArrowDown', 'not-plastic': 'ArrowRight' }
    const page = screen.getByRole('dialog')
    fireEvent.keyDown(page, { key: 'ArrowUp' })
    const turned = saying()

    // 2. Do one thing: put three away
    for (const bit of ten.slice(0, 3))
      fireEvent.keyDown(page, { key: arrow[bit.tub] })

    // 3. Check: it turned over, and all three are in the right tub
    expect(turned).toBe(bitWords[ten[0]!.id]!.turned)
    expect(soFar()).toBe('3 of ten sorted, and 3 of them in the right tub')
  })

  it('lets you drag a bit into a tub, and put it down again on the belt', () => {
    // 1. Set up: the first bit under your thumb, on the picture as big as an ordinary phone has it
    const { ten } = openBelt()
    const { lefts, tub, bit } = layoutFor(187, 210)
    const finger = { pointerId: 1, clientX: 100, clientY: 100 }
    const drag = (x: number, y: number) => {
      fireEvent.pointerDown(theBit(), finger)
      act(() => void vi.advanceTimersByTime(300))
      fireEvent.pointerMove(theBit(), { ...finger, clientX: 100 + x, clientY: 100 + y })
      fireEvent.pointerUp(theBit(), { ...finger, clientX: 100 + x, clientY: 100 + y })
    }
    drag(4, -30)
    const putDown = soFar()

    // 2. Do one thing: drag it to the middle of the tub it goes in
    const middle = lefts[TUBS.indexOf(ten[0]!.tub)]! + tub.wide / 2
    drag((middle - bit.x - 16) * 2, (tub.top + 8 - bit.y - 16) * 2)

    // 3. Check: nothing the first time, and in the right tub the second
    expect(putDown).toBe('0 of ten sorted, and 0 of them in the right tub')
    expect(soFar()).toBe('1 of ten sorted, and 1 of them in the right tub')
  })

  it('turns a bit over when you tap it, however your thumb wobbles', () => {
    // 1. Set up: a thumb on the first bit
    const { ten } = openBelt()
    fireEvent.pointerDown(theBit(), { pointerId: 1, clientX: 50, clientY: 50 })
    fireEvent.pointerMove(theBit(), { pointerId: 1, clientX: 53, clientY: 48 })

    // 2. Do one thing: lift it
    fireEvent.pointerUp(theBit(), { pointerId: 1, clientX: 53, clientY: 48 })

    // 3. Check: turned over, and still on the belt
    expect(saying()).toBe(bitWords[ten[0]!.id]!.turned)
    expect(soFar()).toMatch(/^0 of ten/)
  })

  it('is as you left it when you say Not now, even in another week and with more in your bag', () => {
    // 1. Set up: three in their tubs, the page shut, and a week later with five more bits
    const { session, ten } = openBelt()
    for (const bit of ten.slice(0, 3))
      intoThe(bit.tub)
    press('Not now')
    const left = session.getShown().save
    cleanup()

    // 2. Do one thing: open it again
    const { ten: again } = openBelt({ ...left, day: 16, beach: { ...left.beach, day: 16, bits: 18 } })

    // 3. Check: none used up, the same ten, and the same three in the tubs
    expect(left.beach.bits).toBe(13)
    expect(again).toEqual(ten)
    expect(soFar()).toBe('3 of ten sorted, and 3 of them in the right tub')
  })
})

describe('winding what you sorted', () => {
  /** All ten away, with this many of them in the wrong tub. */
  function sortAll(wrong: number, save?: Partial<Save>) {
    const belt = openBelt(save)
    belt.ten.forEach((bit, index) => intoThe(index < wrong ? wrongFor(bit.tub) : bit.tub))
    return belt
  }

  it.each([
    { wrong: 3, name: 'A spool of speckled filament', lumpy: undefined },
    { wrong: 4, name: 'A spool of lumpy filament', lumpy: 3 },
  ])('makes three prints of Beach with $wrong wrong: $name', ({ wrong, name, lumpy }) => {
    // 1. Set up: all ten sorted
    const { session } = sortAll(wrong)
    const { finishes, beach } = session.getShown().save

    // 2. Do one thing: watch it go round
    wait()

    // 3. Check: three prints, ten bits gone, how it looks, and how many were right
    expect([finishes.beach, beach.bits, beach.lumpy]).toEqual([3, 3, lumpy])
    screen.getByRole('img', { name })
    expect(saying()).toBe(woundSaying(10 - wrong, wrong <= 3))
  })

  it('is yours from the tenth one on, whether or not you stay to watch', () => {
    // 1. Set up: all ten sorted, and the spool still going round
    const { session } = sortAll(0)
    const during = saying()

    // 2. Do one thing: leave
    press('Keep it')

    // 3. Check: it had not finished, the page is gone, and the filament is on the rack
    expect(during).toContain('round it goes')
    expect(session.getShown().page).toBeNull()
    expect(session.getShown().save.finishes.beach).toBe(3)
  })

  it('offers another ten only when you have them', () => {
    // 1. Set up: a bag with twenty-three in it, and one with thirteen
    sortAll(0)
    const few = screen.queryByRole('button', { name: 'Sort ten more' })
    cleanup()
    sortAll(0, withBits(23))

    // 2. Do one thing: go again
    press('Sort ten more')

    // 3. Check: not offered with three left, and a fresh ten with thirteen
    expect(few).toBeNull()
    expect(soFar()).toMatch(/^0 of ten/)
  })

  it('is on the spool already for somebody who has asked for steady lights', () => {
    // 1. Set up: steady lights
    updatePrefs({ isSteady: true })

    // 2. Do one thing: sort all ten, and wait for nothing
    sortAll(0)

    // 3. Check: wound, and nothing flying through the air on the way
    screen.getByRole('img', { name: 'A spool of speckled filament' })
    expect(document.querySelector('.lf-flying')).toBeNull()
  })
})
