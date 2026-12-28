import type { Session } from '@/game/session'
import { everyPart, find, partWords, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { benchFor, jawAt, mostPast, readingAt, SNAP } from '@/features/measuring/bench'
import { isDrawn, thingFor } from '@/features/measuring/things'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  // Nothing is painted here, and nothing slides by itself: a tap is there at once.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
  updatePrefs({ isSteady: true })
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const measuring = (part: string) => openPage({ kind: 'measure', part }, { save: { asked: [part] } })
const slider = () => screen.getByRole<HTMLInputElement>('slider')
const reading = () => Number.parseFloat(slider().getAttribute('aria-valuetext')!)
const bench = () => screen.getByTestId('bench')
const said = () => screen.getByRole('status').textContent
const written = () => within(screen.getByRole('list', { name: 'Sizes' })).getAllByRole('listitem').map(item => item.textContent)
const writeDown = () => fireEvent.click(screen.getByRole('button', { name: 'Write it down' }))
const thumb = (x: number, pointerId = 1) => ({ clientX: x, clientY: 300, pointerId })
/** Slides it with a key, away from the end it starts at. It stops at the right place, wherever that is. */
const slideAllTheWay = () => fireEvent.change(slider(), { target: { value: slider().value === '0' ? '100' : '0' } })

const withSizes = everyPart(village).filter(({ sizes }) => sizes.length > 0)
const everySize = everyPart(village).flatMap(({ id, sizes }) => sizes.map(size => ({ id, size })))

describe('sliding the callipers', () => {
  it('snaps to the right place when the thumb is near it', () => {
    // 1. Set up: a thumb on the callipers, open round what is left of the tram lever, which is 14 mm across
    measuring('tram-lever')
    const open = reading()
    fireEvent.pointerDown(bench(), thumb(300))

    // 2. Do one thing: slide in, a little and then to within a few points of the lever
    fireEvent.pointerMove(bench(), thumb(270))
    const half = reading()
    fireEvent.pointerMove(bench(), thumb(224))

    // 3. Check: the reading ran down as they closed, and they went the last bit by themselves, to 14 exactly
    expect(open).toBeGreaterThan(half)
    expect(half).toBeGreaterThan(14)
    expect(reading()).toBe(14)
    expect(said()).toBe('Touching both sides. Write it down.')
  })

  it('goes too far if you do, says so, and will not write that down', () => {
    // 1. Set up: a thumb on the callipers, open round the 14 mm lever
    measuring('tram-lever')
    fireEvent.pointerDown(bench(), thumb(300))

    // 2. Do one thing: slide a long way too far, and press the button
    fireEvent.pointerMove(bench(), thumb(-400))
    writeDown()

    // 3. Check: it reads less than the lever is, it says to come back, and nothing is on the page
    expect(reading()).toBeLessThan(14)
    expect(said()).toBe('Too far. That’s a squeeze. Back a bit.')
    expect(written()[0]).toMatch(/not written down yet$/)
    // And back again is all it takes.
    fireEvent.pointerMove(bench(), thumb(216))
    expect(reading()).toBe(14)
  })

  it('opens the jaws out to the sides of a hole', () => {
    // 1. Set up: the square hole in the gate, which is 8 mm
    measuring('gate-handle')
    const shut = reading()
    fireEvent.pointerDown(bench(), thumb(100))

    // 2. Do one thing: slide out
    const { open } = benchFor(187, 210, thingFor('gate-handle', find(village, 'gate-handle').sizes[0]!), 8)
    fireEvent.pointerMove(bench(), thumb(100 - 2 * open - 3))
    const there = reading()
    fireEvent.pointerMove(bench(), thumb(500))

    // 3. Check: it started small, snapped to 8, and went on past it when the thumb did
    expect(shut).toBeLessThan(8)
    expect(there).toBe(8)
    expect(reading()).toBeGreaterThan(8)
    expect(said()).toBe('Too far. That’s a stretch. Back a bit.')
  })

  it('leaves the jaws where they were when a call takes the thumb away', () => {
    // 1. Set up: a thumb that has slid part of the way in
    measuring('tram-lever')
    fireEvent.pointerDown(bench(), thumb(300))
    fireEvent.pointerMove(bench(), thumb(270))
    const half = reading()

    // 2. Do one thing: the phone rings, and the thumb comes back somewhere else
    fireEvent.pointerCancel(bench(), thumb(270))
    fireEvent.pointerMove(bench(), thumb(100))
    const after = reading()
    fireEvent.pointerDown(bench(), thumb(200, 2))
    fireEvent.pointerMove(bench(), thumb(190, 2))

    // 3. Check: nothing moved without a thumb on it, and then it went on from there
    expect(after).toBe(half)
    expect(reading()).toBeLessThan(half)
    expect(reading()).toBeGreaterThan(14)
  })

  it('takes no notice of a second finger', () => {
    // 1. Set up: one thumb on the callipers
    measuring('tram-lever')
    fireEvent.pointerDown(bench(), thumb(300))
    const open = reading()

    // 2. Do one thing: another finger comes down and slides
    fireEvent.pointerDown(bench(), thumb(200, 2))
    fireEvent.pointerMove(bench(), thumb(20, 2))

    // 3. Check: they have not moved
    expect(reading()).toBe(open)
  })

  it('buzzes and bleeps once as they touch, and not again until they have been moved off it', () => {
    // 1. Set up: a thumb on the callipers
    const buzz = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    const bleep = vi.spyOn(sound, 'play').mockImplementation(() => {})
    measuring('tram-lever')
    fireEvent.pointerDown(bench(), thumb(300))

    // 2. Do one thing: close them, tremble at the edge of it, go too far, and come back
    fireEvent.pointerMove(bench(), thumb(225))
    const atFirst = buzz.mock.calls.length
    fireEvent.pointerMove(bench(), thumb(228))
    fireEvent.pointerMove(bench(), thumb(225))
    const trembling = buzz.mock.calls.length
    fireEvent.pointerMove(bench(), thumb(180))
    fireEvent.pointerMove(bench(), thumb(214))

    // 3. Check: one, still one, then two, and a bleep with each
    expect([atFirst, trembling, buzz.mock.calls.length]).toEqual([1, 1, 2])
    expect(bleep.mock.calls).toEqual([['spot-on'], ['spot-on']])
  })
})

describe('measuring without sliding', () => {
  it('goes to where you tap, and snaps if that is near enough', () => {
    // 1. Set up: the callipers open round the lever, whose far side is 148 points across
    measuring('tram-lever')
    const { left, span } = benchFor(187, 210, thingFor('tram-lever', find(village, 'tram-lever').sizes[0]!), 14)
    const tap = (x: number) => {
      fireEvent.pointerDown(bench(), thumb(x))
      fireEvent.pointerUp(bench(), thumb(x))
      return reading()
    }

    // 2. Do one thing: tap the middle of the lever, and then its side
    const read = [tap(2 * left + span), tap(2 * (left + span) + 5)]

    // 3. Check: too far, and then touching
    expect(read[0]).toBeLessThan(14)
    expect(read[1]).toBe(14)
  })

  it('stops at the right place on the way past with a key, which cannot feel the snap', () => {
    // 1. Set up: the callipers, wide open
    measuring('tram-lever')

    // 2. Do one thing: press Home, which is all the way to the other end, twice
    fireEvent.change(slider(), { target: { value: '0' } })
    const once = reading()
    fireEvent.change(slider(), { target: { value: '0' } })

    // 3. Check: at 14 the first time, and past it only if you go on
    expect(once).toBe(14)
    expect(reading()).toBeLessThan(14)
  })

  it('moves a tenth of the way for each press of a key or swipe of a screen reader, and says the reading', () => {
    // 1. Set up: the callipers, wide open
    measuring('tram-lever')
    const before = [slider().value, slider().getAttribute('aria-valuetext')]

    // 2. Do one thing: press the left arrow, which a browser takes as one small step
    fireEvent.change(slider(), { target: { value: '99.5' } })

    // 3. Check: a tenth of the way, not a two hundredth, and a new reading in words
    expect(before[0]).toBe('100')
    expect(slider().value).toBe('90')
    expect(slider().getAttribute('aria-valuetext')).toMatch(/^\d+\.\d millimetres$/)
    expect(slider().getAttribute('aria-valuetext')).not.toBe(before[1])
  })
})

describe('writing it down', () => {
  it('will not write a guess', () => {
    // 1. Set up: the callipers not touching yet
    const { session } = measuring('gate-handle')

    // 2. Do one thing: press the button anyway
    const isShut = screen.getByRole('button', { name: 'Write it down' }).getAttribute('aria-disabled')
    writeDown()

    // 3. Check: it says why, and nothing is written or measured
    expect(isShut).toBe('true')
    expect(said()).toBe('Not touching yet, so that would be a guess.')
    expect(written()).toEqual(['Square hole?not written down yet'])
    expect(session.getShown().save.measured).toEqual([])
  })

  it('asks for the next size, with the callipers open again', () => {
    // 1. Set up: touching both sides of the lever
    const { session } = measuring('tram-lever')
    slideAllTheWay()

    // 2. Do one thing: write it down
    writeDown()

    // 3. Check: 14 mm is on the page, the other way round is next, and the part is not measured yet
    expect(written()).toEqual(['Across14 mm', 'Front to back?not written down yet'])
    expect(said()).toBe('Good. Now front to back. Slide the jaws in until they just touch.')
    expect(reading()).toBeGreaterThan(9)
    expect(session.getShown().save.measured).toEqual([])
  })

  it('closes by itself after the last size, and somebody says something', () => {
    // 1. Set up: both sizes of the lever, the second one touching
    const { session } = measuring('tram-lever')
    slideAllTheWay()
    writeDown()
    slideAllTheWay()

    // 2. Do one thing: write it down, and wait a moment
    writeDown()
    const atOnce = [said(), session.getShown().page?.kind]
    act(() => vi.advanceTimersByTime(1000))

    // 3. Check: you saw the last one written, then the page went, and the lever is measured
    expect(atOnce).toEqual(['That’s the whole shape.', 'measure'])
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(session.getShown().line?.words).toMatch(/^It got pulled hard/)
    expect(session.getShown().save.measured).toEqual(['tram-lever'])
  })

  it('keeps the measurement even if you leave before the page has gone', () => {
    // 1. Set up: the gate, touching
    const { session } = measuring('gate-handle')
    slideAllTheWay()

    // 2. Do one thing: write it down, and back out at once
    writeDown()
    act(() => session.pressB())
    act(() => vi.advanceTimersByTime(1000))

    // 3. Check: the page has gone, and the gate is measured
    expect(session.getShown().page).toBeNull()
    expect(session.getShown().save.measured).toEqual(['gate-handle'])
  })

  it('does not shut the next page you open, if you leave before it has gone by itself', () => {
    // 1. Set up: the gate written down, and the page backed out of at once
    const { session } = measuring('gate-handle')
    slideAllTheWay()
    writeDown()
    act(() => session.pressB())

    // 2. Do one thing: open the notebook, and wait longer than the last look takes
    act(() => session.open({ kind: 'notebook' }))
    act(() => vi.advanceTimersByTime(2000))

    // 3. Check: still reading it
    expect(session.getShown().page).toEqual({ kind: 'notebook' })
  })

  it('measures nothing if you leave half way', () => {
    // 1. Set up: one of the lever’s two sizes written down
    const { session } = measuring('tram-lever')
    slideAllTheWay()
    writeDown()

    // 2. Do one thing: leave
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))

    // 3. Check: back in the village, with the lever still to measure
    expect(session.getShown().page).toBeNull()
    expect(session.getShown().save.measured).toEqual([])
  })
})

describe('from the last size to how much room to leave', () => {
  const slidesIn = (seen: string[]) => openPage({ kind: 'measure', part: 'hatch-catch' }, { save: { asked: ['hatch-catch'], seen } })
  const lastSize = () => {
    for (const _size of find(village, 'hatch-catch').sizes) {
      slideAllTheWay()
      writeDown()
    }
    act(() => vi.advanceTimersByTime(1000))
  }
  /** One press of A, for the one thing there is to hear. */
  const hearIt = (session: Session) => act(() => {
    session.pressA()
  })

  it('says what you made of the thing, and goes straight on, on the same mat, once you have met it', () => {
    // 1. Set up: the hatch catch, which slides on, and somebody who has done this before
    const { session, shown } = slidesIn(['taught-fit'])

    // 2. Do one thing: write down the last of its sizes, and wait a moment
    lastSize()
    const said = shown().line?.words
    hearIt(session)

    // 3. Check: one line about the thing itself and nothing else, and the page is there with the same shape as the one before
    expect(said).toBe(partWords['hatch-catch']!.measured)
    expect(shown().line).toBeNull()
    expect(shown().page).toEqual({ kind: 'bench', part: 'hatch-catch', skill: 'fit' })
    expect(screen.getByRole('dialog', { name: 'Room for the catch' }).className).toContain('lf-matted')
  })

  it('is finished with once that is settled, and nobody has a word to add', () => {
    // 1. Set up: at the page for how much room, straight from measuring, on the one that is lit
    const { session, shown } = slidesIn(['taught-fit'])
    lastSize()
    hearIt(session)

    // 2. Do one thing: take it as it is
    fireEvent.click(screen.getByRole('button', { name: 'That’ll do' }))

    // 3. Check: it is measured, the room is written down with it, and the thing itself was talked about before, not after
    expect(shown().save.measured).toEqual(['hatch-catch'])
    expect(shown().save.settled['hatch-catch']).toEqual({ fit: 'neat' })
    expect([shown().line, shown().page]).toEqual([null, null])
  })
})

describe('every part in the village', () => {
  it.each(withSizes)('can be measured: $id', ({ id, sizes }) => {
    // 1. Set up: its page
    const { session } = measuring(id)
    const read: number[] = []

    // 2. Do one thing: slide and write down, for each size
    for (const _size of sizes) {
      slideAllTheWay()
      read.push(reading())
      writeDown()
    }

    // 3. Check: the callipers read what is in the village’s list, all of it is on the page, and it is measured
    expect(read).toEqual(sizes.map(({ mm }) => mm))
    expect(written()).toEqual(sizes.map(({ name, mm }) => expect.stringMatching(new RegExp(`^${name}${mm} mm$`, 'i'))))
    expect(session.getShown().save.measured).toEqual([id])
  })

  it('has a picture for every one of its sizes', () => {
    // 1. Set up: every size there is
    // 2. Do one thing: leave out the ones with a drawing
    const plain = everySize.filter(({ id, size }) => !isDrawn(id, size))

    // 3. Check: none is left
    expect(plain).toEqual([])
  })

  it('gets the tape measure over 150 mm, and callipers up to it', () => {
    // 1. Set up: every size there is
    // 2. Do one thing: see which gets the tape
    const taped = everySize.filter(({ id, size }) => thingFor(id, size).how === 'tape').map(({ size }) => size.mm)

    // 3. Check: all of the long ones, and none of the others
    expect(taped).toEqual(everySize.map(({ size }) => size.mm).filter(mm => mm > 150))
    expect(taped.length).toBeGreaterThan(0)
  })

  it('is measured from the inside when it is a hole', () => {
    // 1. Set up: every size with a hole in its name, that is short enough for callipers
    const holes = everySize.filter(({ size }) => /hole|recess|bore|slot height/.test(size.name) && size.mm <= 150)

    // 2. Do one thing: see how each is measured
    const ways = new Set(holes.map(({ id, size }) => thingFor(id, size).how))

    // 3. Check: only ever from the inside
    expect([...ways]).toEqual(['inside'])
  })
})

describe('the bench', () => {
  const SCREENS = [[374, 488], [344, 288], [304, 176], [333, 375], [422, 390], [512, 768]] as const

  it.each(SCREENS)('has room to slide, and keeps the reading in the picture, at %i by %i points', (width, height) => {
    for (const { id, size } of everySize) {
      // 1. Set up: something on the bench on this screen
      const thing = thingFor(id, size)
      const made = benchFor(width / 2, height / 2, thing, size.mm)

      // 2. Do one thing: slide from the start until it touches
      const [start, end, past] = [jawAt(made, 1), jawAt(made, 0), jawAt(made, mostPast(made))]

      // 3. Check: at least 24 points to slide, room to go past it, all of the housing in sight, and the right reading there
      expect(Math.abs(start - end), `${id} ${size.name}`).toBeGreaterThanOrEqual(12)
      expect(Math.abs(past - end), `${id} ${size.name}`).toBeGreaterThan(SNAP * 1.6)
      expect(Math.max(start, end, past) + 58, `${id} ${size.name}`).toBeLessThanOrEqual(width / 2)
      expect(Math.min(start, end, past), `${id} ${size.name}`).toBeGreaterThan(0)
      expect(readingAt(made, size.mm, 0)).toBe(size.mm)
    }
  })
  it('has the right place somewhere different along the slider from one thing to the next', () => {
    // 1. Set up: every size there is, on an ordinary phone
    const benches = everySize.map(({ id, size }) => benchFor(187, 210, thingFor(id, size), size.mm))

    // 2. Do one thing: see how far along the right place is, from where it starts to as far as it goes
    const places = benches.map(bench => 1 / (1 - mostPast(bench)))

    // 3. Check: never at the end, never hard by the start, and not where the last one was more often than not
    expect(Math.max(...places)).toBeLessThan(0.95)
    expect(Math.min(...places)).toBeGreaterThan(0.5)
    const moved = places.filter((place, index) => index === 0 || Math.abs(place - places[index - 1]!) > 0.03)
    expect(moved.length / places.length).toBeGreaterThan(0.6)
  })
})
