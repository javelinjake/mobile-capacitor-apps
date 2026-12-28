import type { Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { cornersSkill, find, LAST_TURN, LAYER, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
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

const FLAP = 'letterbox-flap'
const PRINTER = 'printer-1'
const PLASTIC = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }

/** The second morning, at the first layer of the letterbox flap, about to go on in PETG, with this many neat ones behind you. */
function layingIt(neatSoFar: number, patch: Partial<Save> = {}) {
  const page: AppPage = { kind: 'printer', printer: PRINTER, item: FLAP, plastic: 'PETG' }
  const made = openPage(page, { save: { day: 2, asked: [FLAP], measured: [FLAP], spools: PLASTIC, skills: { layer: neatSoFar }, ...patch } })
  fireEvent.click(screen.getByRole('button', { name: /^Print it/ }))
  // Long enough to have looked at it: a press before that is the rest of a double tap.
  wait(500)
  return made
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const holdButton = () => screen.getByRole('button', { name: 'Hold to lower' })
const bed = () => screen.getByTestId('layer')
/** A little at a time, so that the page is drawn again as things happen, as it would be. */
function wait(ms: number) {
  for (let gone = 0; gone < ms; gone += 100)
    act(() => vi.advanceTimersByTime(100))
}
const said = () => screen.getByRole('status').textContent
const job = (save: Save) => save.printers.find(({ id }) => id === PRINTER)!.job
const WHOLE_LINE = LAYER.lasts + 500
const LAST_LOOK = 3000

describe('laying the first line', () => {
  it('comes between choosing the plastic and the print starting', () => {
    // 1. Set up: a letterbox flap, which is flat and wide and wants a good first layer
    // 2. Do one thing: press print
    const { shown } = layingIt(1)

    // 3. Check: you are at the bed, and nothing has started or been used
    screen.getByRole('dialog', { name: 'The first layer' })
    expect(job(shown().save)).toBeNull()
    expect(shown().save.spools).toEqual(PLASTIC)
  })

  it('waits for you: nothing moves until you hold', () => {
    // 1. Set up: at the bed
    layingIt(1)
    const before = said()

    // 2. Do one thing: do nothing at all, for longer than a whole line takes
    wait(WHOLE_LINE)

    // 3. Check: still waiting, saying the same
    expect(said()).toBe(before)
    holdButton()
  })

  it('ticks the phone as you press, and never while you hold or when you let go', () => {
    // 1. Set up: at the bed, with a phone that counts
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    const buzz = vi.spyOn(haptics, 'buzz').mockImplementation(() => {})
    layingIt(1)
    tick.mockClear()

    // 2. Do one thing: hold for a second and a half, and let go
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    const onPress = tick.mock.calls.length
    wait(1500)
    fireEvent.pointerUp(bed(), { pointerId: 1 })
    wait(200)

    // 3. Check: one, and still one
    expect(onPress).toBe(1)
    expect(tick).toHaveBeenCalledTimes(1)
    expect(buzz).not.toHaveBeenCalled()
  })

  it('is loud or quiet with the gap, and silent when it is over', () => {
    // 1. Set up: at the bed, with a speaker that writes down each gap
    const heard: (number | null)[] = []
    vi.spyOn(sound, 'layLine').mockImplementation(gap => heard.push(gap))
    layingIt(1)

    // 2. Do one thing: hold all the way down for half a second, let go for half a second, and leave
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    wait(600)
    const low = heard.at(-1)!
    fireEvent.pointerUp(bed(), { pointerId: 1 })
    wait(700)
    const high = heard.at(-1)!
    press('Not now')

    // 3. Check: near nothing, then more of a gap, then not a sound
    expect(low).toBeLessThan(0.5)
    expect(high).toBeGreaterThan(low)
    expect(heard.at(-1)).toBeNull()
  })

  it('calls out when you are too low or too high, and what to do about it, as you go', () => {
    // 1. Set up: at the bed
    layingIt(1)

    // 2. Do one thing: hold for too long, let go for too long, and hold again until it is right
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    wait(1200)
    const low = said()
    fireEvent.pointerUp(bed(), { pointerId: 1 })
    wait(2500)
    const high = said()
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    for (let tenths = 0; tenths < 20 && said() === high; tenths++)
      wait(100)

    // 3. Check: each says which it is and which way to go, and nothing is wrong once it is right
    expect(low).toBe('Too low. Let go a bit.')
    expect(high).toBe('Too high. Hold it down.')
    expect(said()).toBe('Keep it flat, like an envelope.')
  })

  it('is started by the quickest tap there is', () => {
    // 1. Set up: at the bed
    layingIt(1)

    // 2. Do one thing: press and let go in the same instant, and leave it alone
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    fireEvent.pointerUp(bed(), { pointerId: 1 })
    wait(WHOLE_LINE)

    // 3. Check: the whole line went down
    screen.getByRole('button', { name: 'Carry on' })
  })

  it.each([
    { was: 'low', does: () => fireEvent.pointerDown(bed(), { pointerId: 1 }) },
    { was: 'high', does: () => {
      fireEvent.pointerDown(bed(), { pointerId: 1 })
      fireEvent.pointerUp(bed(), { pointerId: 1 })
    } },
  ])('says it was too $was, when that is what made a nest of it', ({ was, does }) => {
    // 1. Set up: at the bed
    layingIt(1)

    // 2. Do one thing: do the same wrong thing from one end to the other
    does()
    wait(WHOLE_LINE)

    // 3. Check: you know what to do differently next time
    expect(said()).toBe(`Too ${was} for too long. It’s coming up off the bed.`)
  })

  it.each([
    { how: 'the button', down: () => fireEvent.pointerDown(holdButton(), { pointerId: 1 }) },
    { how: 'Z', down: () => fireEvent.keyDown(window, { key: 'z' }) },
    { how: 'the space bar', down: () => fireEvent.keyDown(window, { key: ' ' }) },
  ])('can be held with $how', ({ down }) => {
    // 1. Set up: at the bed
    layingIt(1)

    // 2. Do one thing: hold
    down()
    wait(100)

    // 3. Check: the line is going down
    expect(said()).toMatch(/Keep it flat/)
  })

  it('lets go when the key comes up, even with Ctrl held down by then', () => {
    // 1. Set up: at the bed, holding Z until it is too low
    layingIt(1)
    fireEvent.keyDown(window, { key: 'z' })
    wait(1200)
    const held = said()

    // 2. Do one thing: let go of Z with another finger on Ctrl
    fireEvent.keyUp(window, { key: 'z', ctrlKey: true })
    wait(2500)

    // 3. Check: the nozzle came up
    expect(held).toMatch(/^Too low/)
    expect(said()).toMatch(/^Too high/)
  })

  it.each([
    { what: 'a call comes in', does: () => fireEvent(window, new Event('blur')) },
    { what: 'the app goes away', does: () => fireEvent(document, new Event('visibilitychange')) },
  ])('lets go when $what', ({ does }) => {
    // 1. Set up: at the bed, holding until it is too low
    layingIt(1)
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    wait(1200)

    // 2. Do one thing: have something else take the screen, with the thumb still down
    does()
    wait(2500)

    // 3. Check: the nozzle came up
    expect(said()).toMatch(/^Too high/)
  })

  it('leaves Space and Enter to whatever other button you are on', () => {
    // 1. Set up: at the bed, on the button for the corners
    layingIt(1)
    const corners = screen.getByRole('button', { name: 'Corners instead' })
    const before = said()

    // 2. Do one thing: press both on it
    const isLeftAlone = [' ', 'Enter'].map(key => fireEvent.keyDown(corners, { key }))
    wait(300)

    // 3. Check: the browser gets them, to press that button with, and the line has not begun
    expect(isLeftAlone).toEqual([true, true])
    expect(said()).toBe(before)
  })

  it('takes no notice of the second half of a double tap on the button that opened it', () => {
    // 1. Set up: on the printer’s page, about to print
    const page: AppPage = { kind: 'printer', printer: PRINTER, item: FLAP, plastic: 'PETG' }
    openPage(page, { save: { day: 2, asked: [FLAP], measured: [FLAP], spools: PLASTIC, skills: { layer: 1 } } })
    press(screen.getByRole('button', { name: /^Print it/ }).textContent!)
    wait(100)
    const before = said()

    // 2. Do one thing: tap again, where the button to hold is now
    fireEvent.pointerDown(holdButton(), { pointerId: 1 })
    fireEvent.pointerUp(holdButton(), { pointerId: 1 })
    wait(1000)

    // 3. Check: still waiting for you
    expect(said()).toBe(before)
  })

  it('is a nest if you hold it down all the way, which costs the plastic and nothing else', () => {
    // 1. Set up: at the bed
    const { shown } = layingIt(1)

    // 2. Do one thing: hold from one end to the other, and wait for the page to go
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    wait(WHOLE_LINE)
    const seen = said()
    wait(LAST_LOOK)

    // 3. Check: it came up off the bed, one print of plastic has gone, the job is still there and nothing is printing
    expect(seen).toMatch(/coming up off the bed/)
    expect(shown().save.spools.PETG).toBeLessThan(PLASTIC.PETG)
    expect(job(shown().save)).toBeNull()
    expect(shown().save.asked).toEqual([FLAP])
    expect(shown().save.settled[FLAP]).toBeUndefined()
  })

  it('goes back to the printer after a nest, with the plastic still picked', () => {
    // 1. Set up: a nest
    const { session, shown } = layingIt(1)
    fireEvent.pointerDown(bed(), { pointerId: 1 })
    wait(WHOLE_LINE + LAST_LOOK)

    // 2. Do one thing: hear about it
    act(() => {
      while (shown().line)
        session.pressA()
    })

    // 3. Check: one press from another go
    expect(shown().page).toMatchObject({ kind: 'printer', item: FLAP, plastic: 'PETG' })
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /^Print/ }).disabled).toBe(false)
  })
})

describe('getting past it with no steady hand', () => {
  it('has "Just print it" beside the line and beside the corners, which starts the print and is fine', () => {
    for (const isOnCorners of [false, true]) {
      // 1. Set up: at the bed, one way and then the other
      updatePrefs({ hasSteadyHands: isOnCorners })
      const { shown } = layingIt(1)

      // 2. Do one thing: just print it
      press('Just print it')

      // 3. Check: it is on the printer in what you picked, and every page has gone
      expect(job(shown().save)).toMatchObject({ part: FLAP, plastic: 'PETG' })
      expect(shown().page).toBeNull()
      expect(job(shown().save)).not.toHaveProperty('isNeat')
      cleanup()
    }
  })

  it('opens on the corners with "Steady hands" on, and either way has a button for the other', () => {
    // 1. Set up: "Steady hands" is on
    updatePrefs({ hasSteadyHands: true })
    layingIt(1)
    const corners = screen.getAllByRole('group').length

    // 2. Do one thing: ask for the line instead, and then for the corners again
    press('A line instead')
    const line = screen.queryByTestId('layer')
    press('Corners instead')

    // 3. Check: the corners, the line, the corners
    expect(corners).toBe(4)
    expect(line).not.toBeNull()
    expect(screen.getAllByRole('group')).toHaveLength(4)
  })

  it('is neat once the paper just drags at all four corners, however long you take', () => {
    // 1. Set up: the corners, and where each of them should be
    updatePrefs({ hasSteadyHands: true })
    const { shown } = layingIt(1)
    const { save } = shown()
    const { corners } = cornersSkill.begin({ village, save, part: find(village, FLAP), printer: PRINTER })
    const knobs = screen.getAllByRole('group')

    // 2. Do one thing: turn each to where it drags, with a cup of tea in the middle, and print it
    corners.forEach(({ at, right }, index) => {
      const knob = within(knobs[index]!).getByRole('button', { name: right > at ? / up/ : / down/ })
      for (let turn = 0; turn < Math.abs(right - at); turn++)
        fireEvent.click(knob)
      wait(60_000)
    })
    const words = said()
    press('Print it')

    // 3. Check: the page says all four drag, and the print that starts is a neat one
    expect(words).toMatch(/^All four just drag/)
    expect(job(shown().save)).toMatchObject({ part: FLAP })
    expect(job(shown().save)!.isNeat).toBe(true)
  })

  it('says in words what the paper is doing at the corner you turned', () => {
    // 1. Set up: the corners, and one of them that can be too low and too high
    updatePrefs({ hasSteadyHands: true })
    const { save } = layingIt(1).shown()
    const { corners } = cornersSkill.begin({ village, save, part: find(village, FLAP), printer: PRINTER })
    const index = corners.findIndex(({ right }) => right > 0 && right < LAST_TURN)
    const corner = screen.getAllByRole('group')[index]!

    // 2. Do one thing: turn it all the way down, and then all the way up
    const turnIt = (way: RegExp) => {
      for (let turn = 0; turn < LAST_TURN; turn++)
        fireEvent.click(within(corner).getByRole('button', { name: way }))
      return [said(), corner.querySelector('.lf-corner-paper')!.textContent]
    }
    const [low, high] = [turnIt(/ down/), turnIt(/ up/)]

    // 3. Check: which corner and which way to turn it, and the corner says the same
    const name = corner.getAttribute('aria-label')
    expect(low).toEqual([`${name} is loose. Turn it up.`, 'Loose'])
    expect(high).toEqual([`${name} is stuck. Turn it down.`, 'Stuck'])
  })
})

describe('"The usual way" for a first layer', () => {
  it('goes down by itself in a moment, and is neat', () => {
    // 1. Set up: somebody who has laid plenty
    const { shown } = layingIt(20)

    // 2. Do one thing: press it, and wait
    press('The usual way')
    wait(LAYER.lasts / 2 + LAST_LOOK)

    // 3. Check: printing, and neat
    expect(job(shown().save)!.isNeat).toBe(true)
  })

  it('has nothing to watch with "Steady lights" on', () => {
    // 1. Set up: the same, on a phone where nothing moves by itself
    updatePrefs({ isSteady: true })
    const { shown } = layingIt(20)

    // 2. Do one thing: press it
    press('The usual way')

    // 3. Check: printing already, and neat
    expect(job(shown().save)!.isNeat).toBe(true)
  })
})
