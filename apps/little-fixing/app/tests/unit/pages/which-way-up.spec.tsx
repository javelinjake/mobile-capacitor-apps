import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { everyPart, find, lying, rightLay, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isModelled } from '@/features/bench/way/models'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { STUFF } from '@/world/art/mat/carve'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** Pulled along its length, and it wants props on its side. So it goes flat. */
const FINGER = 'claw-finger'
const PLASTIC = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }

/** At the page for which way up, with this many neat ones behind you. */
function turning(neatSoFar: number | null, patch: Partial<Save> = {}, page: AppPage = { kind: 'bench', part: FINGER, skill: 'way' }) {
  return openPage(page, { save: { asked: [FINGER], measured: [FINGER], spools: PLASTIC, skills: neatSoFar === null ? {} : { way: neatSoFar }, ...patch } })
}

const ways = () => screen.getAllByRole<HTMLInputElement>('radio')
const way = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(`^${name}`) })
const chosen = () => ways().filter(one => one.checked).map(one => one.closest('label')!.textContent)
const lit = () => ways().filter(one => one.closest('label')!.textContent!.includes(', lit')).map(one => one.closest('label')!.firstElementChild!.nextElementSibling!.textContent)
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
const press = (name: string) => fireEvent.click(button(name))
const said = () => screen.getByRole('status').textContent
const picture = () => screen.getByTestId('way')
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('which way up', () => {
  it('lights the right one the first time ever, and says that is what the light means', () => {
    // 1. Set up: somebody who has never been asked before
    turning(null)

    // 2. Do one thing: look at the three ways
    const bright = lit()

    // 3. Check: one is lit, and it is the right one. It is still in your hand, so there is nothing to agree to yet
    expect(rightLay(find(village, FINGER).way!)).toBe('flat')
    expect(bright).toEqual(['Flat'])
    expect(said()).toMatch(/lit is right/)
    expect(chosen()).toEqual([])
    expect(button('That’ll do').disabled).toBe(true)
  })

  it('lights nothing the second time, and tells you what the arrow is', () => {
    // 1. Set up: one neat one behind you
    turning(1)

    // 2. Do one thing: look at the three ways
    const bright = lit()

    // 3. Check: it is up to you
    expect(bright).toEqual([])
    expect(said()).toMatch(/arrow is how it gets pulled/)
  })

  it('tells you what is wrong with each way as you put it down, before you agree to it', () => {
    // 1. Set up: a page with nothing lit
    turning(1)

    // 2. Do one thing: put it down all three ways
    const words = ['Flat', 'On its side', 'Upright'].map((name) => {
      fireEvent.click(way(name))
      return said()
    })

    // 3. Check: the good one sits on the bed, the next wants props and says what they cost, and the last would come apart
    expect(words[0]).toMatch(/all sits on the bed/)
    expect(words[1]).toMatch(/hangs over nothing.*Props take a third longer/)
    expect(words[2]).toMatch(/A pull would part them/)
  })

  it('bends one as often as you like, for nothing, and keeps what you found out beside each way', () => {
    // 1. Set up: a page, and a save to compare it with
    const { shown } = turning(1)
    const before = shown().save

    // 2. Do one thing: bend one flat, and one upright
    fireEvent.click(way('Flat'))
    press('Bend one and see')
    const held = said()
    fireEvent.click(way('Upright'))
    press('Bend one and see')

    // 3. Check: one holds, one goes ping, both are written down, and it cost nothing
    expect(held).toMatch(/It holds/)
    expect(said()).toMatch(/^Ping!/)
    expect(ways().map(one => one.closest('label')!.lastElementChild!.textContent)).toEqual(['holds', '', 'snaps'])
    expect(shown().save).toBe(before)
  })

  it('says that one still needs its props after it has held, so that it does not look as good as the one that does not', () => {
    // 1. Set up: a claw finger on its side, which is strong and hangs over nothing
    turning(1)
    fireEvent.click(way('On its side'))

    // 2. Do one thing: bend it
    press('Bend one and see')

    // 3. Check: it holds, and what is written beside it is about the props
    expect(said()).toBe('It springs back. It holds, but it still needs its props.')
    expect(ways().map(one => one.closest('label')!.lastElementChild!.textContent)).toEqual(['', 'props', ''])
  })

  it('goes back to how it lies when you turn it over and back, and keeps what you found out underneath', () => {
    // 1. Set up: one that has been bent
    turning(1)
    fireEvent.click(way('Flat'))
    press('Bend one and see')

    // 2. Do one thing: put it on its side, and then flat again
    fireEvent.click(way('On its side'))
    fireEvent.click(way('Flat'))

    // 3. Check: it is about the layers again, because that is what you are looking at
    expect(said()).toMatch(/all sits on the bed/)
    expect(ways().map(one => one.closest('label')!.lastElementChild!.textContent)).toEqual(['holds', '', ''])
  })

  it('lights the two that hold once you have a feel for it, and they are not both neat', () => {
    // 1. Set up: four neat ones behind you
    const { shown } = turning(4, {}, { kind: 'bench', part: FINGER, skill: 'way', at: { printer: 'printer-1' } })
    const words = said()

    // 2. Do one thing: go by the lights, and take the first of them you have not been told about
    const bright = lit()
    fireEvent.click(way('On its side'))
    press('That’ll do')

    // 3. Check: the one that snaps is not lit, and the one with props is still only fine
    expect(words).toBe('You’ve a feel for this now. It’s one of the ones that are lit.')
    expect(bright).toEqual(['Flat', 'On its side'])
    expect(shown().save.settled[FINGER]?.way).toBe('fine')
  })

  it('has the usual way for somebody who has done eight, until they put one down themselves', () => {
    // 1. Set up: eight neat ones behind you, on two phones
    const byHand = turning(8)
    fireEvent.click(way('Flat'))
    const own = [screen.queryByRole('button', { name: 'The usual way' }), button('That’ll do').disabled]
    byHand.unmount()

    // 2. Do one thing: press the usual way on the other
    const { shown } = turning(8)
    press('The usual way')

    // 3. Check: your own button once there is something of yours, and otherwise one press and it is neat
    expect(own).toEqual([null, false])
    expect(shown().save.settled[FINGER]?.way).toBe('neat')
  })

  it('stays as it was when the phone takes your finger away', () => {
    // 1. Set up: a finger on it that has not gone anywhere
    turning(1)
    fireEvent.pointerDown(picture(), { pointerId: 1, clientX: 5, clientY: 5 })

    // 2. Do one thing: a call comes in
    fireEvent.pointerCancel(picture(), { pointerId: 1, clientX: 5, clientY: 5 })

    // 3. Check: that was not a tap, so it is still in your hand
    expect(chosen()).toEqual([])
  })

  it('goes round under your finger, and is down the way it is nearest to when you let go', () => {
    // 1. Set up: a page with a picture on it, and a phone that counts
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    turning(1)
    vi.spyOn(picture(), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 400 } as DOMRect)
    const at = (degrees: number) => ({ pointerId: 1, clientX: 200 + 150 * Math.cos(degrees / 180 * Math.PI), clientY: 200 + 150 * Math.sin(degrees / 180 * Math.PI) })

    // 2. Do one thing: take hold of its side, and go a little over a quarter of the way round
    fireEvent.pointerDown(picture(), at(0))
    for (let degrees = 10; degrees <= 100; degrees += 10)
      fireEvent.pointerMove(picture(), at(degrees))
    fireEvent.pointerUp(picture(), at(100))

    // 3. Check: past halfway to the next way up is the next way up. The phone ticked as it was put down and as it went over
    expect(way('On its side').checked).toBe(true)
    expect(picture().getAttribute('data-lay')).toBe('side')
    expect(tick).toHaveBeenCalledTimes(2)
  })

  it('is put down by a tap, and turned over by the next one', () => {
    // 1. Set up: a page
    turning(1)
    const tap = () => {
      fireEvent.pointerDown(picture(), { pointerId: 1, clientX: 5, clientY: 5 })
      fireEvent.pointerUp(picture(), { pointerId: 1, clientX: 5, clientY: 5 })
      wait(800)
    }

    // 2. Do one thing: tap it four times
    const lays = Array.from({ length: 4 }, () => {
      tap()
      return picture().getAttribute('data-lay')
    })

    // 3. Check: down, and then all the way round
    expect(lays).toEqual(['flat', 'side', 'standing', 'flat'])
  })

  it('reads out how it is lying to anybody who cannot see it', () => {
    // 1. Set up: a page, with the part still over the bed
    turning(1)
    const inHand = picture().getAttribute('aria-label')

    // 2. Do one thing: put it on its side
    fireEvent.click(way('On its side'))

    // 3. Check: which way it is pulled from the start, and then which way the layers go and that it wants props
    expect(inHand).toMatch(/gets pulled along its length/)
    expect(picture().getAttribute('aria-label')).toBe('On its side. The layers are stacked along its width. It gets pulled along its length. It overhangs, so it needs props.')
  })

  it('hands in the way it is lying, and goes back to the printer it came from', () => {
    // 1. Set up: the bench, from the printer
    const { shown } = turning(1, { seen: ['taught-way'] }, { kind: 'printer', printer: 'printer-1', item: FINGER })
    press('To the bench')
    fireEvent.click(way('On its side'))

    // 2. Do one thing: say that will do
    press('That’ll do')

    // 3. Check: fine, and not neat, because it wants props. The printer is there again
    expect(shown().save.settled[FINGER]).toEqual({ way: 'fine' })
    expect(shown().page?.kind).toBe('printer')
  })

  it('stops moving when there is nothing left to move, and never moves by itself with "Steady lights" on', () => {
    // 1. Set up: a page with things moving, and one with them still
    const frames = vi.spyOn(window, 'requestAnimationFrame')
    const bendOne = () => {
      fireEvent.click(way('Flat'))
      press('Bend one and see')
      wait(3000)
      frames.mockClear()
      wait(1000)
      return frames.mock.calls.length
    }

    // 2. Do one thing: bend one on each, and wait
    turning(1)
    const lively = bendOne()
    cleanup()
    updatePrefs({ isSteady: true })
    turning(1)
    fireEvent.click(way('Flat'))
    wait(100)
    frames.mockClear()
    press('Bend one and see')
    wait(1000)

    // 3. Check: nothing is left running on either, and the still one was drawn once, as it ended
    expect(lively).toBe(0)
    expect(frames.mock.calls.length).toBeLessThanOrEqual(2)
    expect(said()).toMatch(/It holds/)
  })

  it('sounds different when it holds and when it snaps', () => {
    // 1. Set up: something to listen with
    const play = vi.spyOn(sound, 'play').mockImplementation(() => {})
    turning(1)

    // 2. Do one thing: bend one that holds, and one that does not
    for (const name of ['Flat', 'Upright']) {
      fireEvent.click(way(name))
      press('Bend one and see')
    }

    // 3. Check: put down, sprung back, put down, ping
    expect(play.mock.calls.map(([name]) => name)).toEqual(['lay-down', 'springs-back', 'lay-down', 'ping'])
  })
})

describe('what is drawn for which way up', () => {
  it('stands it on props you can see, only where it hangs over nothing, and takes them away while it bends', () => {
    // 1. Set up: a canvas that remembers the last thing put on it, and how much of that is the colour of props
    let last = new Uint8ClampedArray()
    const brush: object = new Proxy({}, {
      get: (_, name) => name === 'createImageData'
        ? (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
        : name === 'putImageData' ? ({ data }: ImageData) => void (last = data) : () => {},
      set: () => true,
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never)
    const ivory = [1, 3, 5].map(at => Number.parseInt(STUFF.ivory[1].slice(at, at + 2), 16))
    const countProps = () => Array.from({ length: last.length / 4 }, (_, dot) => dot * 4).filter(at => ivory.every((colour, index) => last[at + index] === colour)).length
    turning(1)

    // 2. Do one thing: put it down flat, and then on its side, looking on the way down too, and bend that one
    const seen = ['Flat', 'On its side'].flatMap(name => [100, 1900].map((ms, index) => {
      if (index === 0)
        fireEvent.click(way(name))
      wait(ms)
      return countProps()
    }))
    press('Bend one and see')
    wait(200)
    seen.push(countProps())
    wait(3000)
    seen.push(countProps())

    // 3. Check: none for the first. For the second, none until it is down, none while it bends, and then the same ones again
    const props = seen[3]!
    expect(seen).toEqual([0, 0, 0, props, 0, props])
    expect(props).toBeGreaterThan(20)
  })

  it('is a shape of its own for everything that asks, wherever it is for', () => {
    // 1. Set up: every part with a way up
    const parts = everyPart(village).filter(part => part.way)

    // 2. Do one thing: leave out the ones that are drawn
    const plain = parts.filter(({ id }) => !isModelled(id)).map(({ id }) => id)

    // 3. Check: none is left to the plain peg
    expect(plain).toEqual([])
    expect(parts.every(({ way: facts }) => lying(facts!, rightLay(facts!)).holds)).toBe(true)
  })
})
