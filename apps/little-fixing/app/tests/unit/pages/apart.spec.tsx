import type { Save } from '@ld/little-fixing-core'
import { apart, breakCalled, BREAKS, kerbWords } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { standInCanvas } from '../canvas'
import { FingerEvent } from '../finger'
import { gameWith, openPage } from '../page'

beforeEach(() => {
  standInCanvas()
  vi.stubGlobal('PointerEvent', FingerEvent)
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const IDS = apart.THINGS.map(({ id }) => id)
const toaster = apart.thingCalled('toaster')!
/** This one on the bench, with everything before it done. */
function waiting(id: string, off: readonly string[] = []): Save['apart'] {
  const index = IDS.indexOf(id)
  return { ...gameWith().save.apart, taken: IDS.slice(0, index + 1), done: IDS.slice(0, index), off: [...off], jar: index * 3 }
}
const open = (id: string, off?: readonly string[]) => openPage({ kind: 'apart', thing: id }, { save: { day: 4, apart: waiting(id, off) } })

/** Every pull it takes, in an order that works. */
function allOff(thing: apart.Thing): apart.Pulls {
  let pulls: apart.Pulls = []
  while (!apart.isInBits(thing, pulls))
    pulls = apart.pull(thing, pulls, apart.inSight(thing, pulls).find(({ id }) => apart.isFree(thing, pulls, id))!.id)
  return pulls
}

const bits = () => within(screen.getByRole('list')).queryAllByRole('button')
const bit = (id: string) => bits().find(({ dataset }) => dataset.piece === id)!
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const said = () => screen.getByRole('status').textContent
const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name })

describe('taking something apart', () => {
  it('takes off what you press, says something about it, and keeps it off', () => {
    // 1. Set up: the toaster on the bench, whole, with a loudspeaker and a phone that count
    const play = vi.spyOn(sound, 'play').mockImplementation(() => {})
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    const { shown } = open('toaster')

    // 2. Do one thing: press the sticker
    fireEvent.click(bit('sticker'))

    // 3. Check: it is off, in the save as well, with its own words, one sound and one tick, and the screw that was under it is there to see
    expect(shown().save.apart.off).toEqual(['sticker'])
    expect(said()).toBe(toaster.pieces.find(({ id }) => id === 'sticker')!.says[0])
    expect([play.mock.calls.length, tick.mock.calls.length]).toEqual([1, 1])
    expect(bits().map(({ dataset }) => dataset.piece)).toContain('screw-right')
  })

  it('only creaks when something is on top, says what, and nothing is any different', () => {
    // 1. Set up: the toaster, whole
    const play = vi.spyOn(sound, 'play').mockImplementation(() => {})
    const { shown } = open('toaster')
    const before = shown().save

    // 2. Do one thing: pull at the cover, which has a sticker and two screws on it
    fireEvent.click(bit('cover'))

    // 3. Check: a creak, what is still on it, and the very same save
    expect(play.mock.calls).toEqual([['apart-creak']])
    expect(said()).toMatch(/^It creaks\. The .+ is still on it\.$/)
    expect(shown().save).toBe(before)
  })

  it('tells somebody who is listening what each bit is, where it is and what is on it', () => {
    // 1. Set up: the toaster, whole
    open('toaster')

    // 2. Do one thing: read out the cover and the sticker
    const read = [bit('cover'), bit('sticker')].map(({ textContent }) => textContent)

    // 3. Check: all three for each of them
    expect(read).toEqual(['The cover, in the middle. The sticker, the left screw and the right screw are on it.', 'The sticker, at the right. Nothing’s on it.'])
  })

  it('counts one tap of a finger once, though a button is under it as well as the picture', () => {
    // 1. Set up: the toaster, whole. The test page draws everything at 0, 0, so a finger there is nearest its top left screw
    const { shown } = open('toaster')
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const picture = screen.getByTestId('apart')

    // 2. Do one thing: tap in the middle of the left screw, the way a phone reports it: down, up, and then a click on the button
    const { left, top, width, height } = bit('screw-left').style
    const at = { clientX: Number.parseFloat(left) + Number.parseFloat(width) / 2, clientY: Number.parseFloat(top) + Number.parseFloat(height) / 2, pointerId: 1 }
    const button = bit('screw-left')
    fireEvent.pointerDown(picture, at)
    fireEvent.pointerUp(picture, at)
    fireEvent.click(button, { detail: 1 })

    // 3. Check: it is off, and nothing else is
    expect(shown().save.apart.off).toEqual(['screw-left'])
  })

  it('still takes A at its word after a finger has touched the mat where there is nothing', () => {
    // 1. Set up: the toaster, and a tap in the far corner of the mat, which has no button under it for a click to land on
    const { shown, container } = open('toaster')
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    fireEvent.pointerDown(screen.getByTestId('apart'), { clientX: 1, clientY: 1, pointerId: 1 })
    fireEvent.pointerUp(screen.getByTestId('apart'), { clientX: 1, clientY: 1, pointerId: 1 })
    act(() => bit('sticker').focus())

    // 2. Do one thing: press A on the sticker, once
    act(() => mainButton(container, LOOK_FIRST)!.click())

    // 3. Check: that one press took it off
    expect(shown().save.apart.off).toEqual(['sticker'])
  })

  it('gives one tick for a tap, and nothing more as you let go of it', () => {
    // 1. Set up: the toaster, and a phone that counts
    const tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
    const { shown } = open('toaster')
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const { left, top } = bit('sticker').style
    const at = { clientX: Number.parseFloat(left) + 4, clientY: Number.parseFloat(top) + 4, pointerId: 1 }

    // 2. Do one thing: tap the sticker, which can be dragged, so it only comes when you let go
    fireEvent.pointerDown(screen.getByTestId('apart'), at)
    fireEvent.pointerUp(screen.getByTestId('apart'), at)

    // 3. Check: it is off, and the phone ticked once
    expect(shown().save.apart.off).toEqual(['sticker'])
    expect(tick).toHaveBeenCalledTimes(1)
  })

  it('goes from one bit to the next with the arrows, and A takes off the one you are on', () => {
    // 1. Set up: the toaster, and one arrow pressed, which only shows where you are
    const { shown, container } = open('toaster')
    key('ArrowDown')
    const start = (document.activeElement as HTMLElement).dataset.piece

    // 2. Do one thing: go round with the arrows until you are on the sticker, and press A
    for (const way of ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowRight']) {
      if ((document.activeElement as HTMLElement).dataset.piece !== 'sticker')
        key(way)
    }
    const on = document.activeElement as HTMLElement
    act(() => mainButton(container, LOOK_FIRST)!.click())

    // 3. Check: you began on a bit, got to the sticker with a ring round it, it is off, and the keyboard is on another bit
    expect(apart.inSight(toaster, []).map(({ id }) => id)).toContain(start)
    expect(on.dataset).toMatchObject({ piece: 'sticker', chosen: 'true' })
    expect(shown().save.apart.off).toEqual(['sticker'])
    expect(bits()).toContain(document.activeElement)
  })

  it.each(apart.THINGS.map(thing => [thing.id, thing] as const))('has room already for everything it will say, so the picture never changes size: %s', (id, thing) => {
    // 1. Set up: it on the bench, whole, and the words that room is kept for
    open(id)
    const room = [...document.querySelectorAll('.lf-more p.invisible')].map(({ textContent }) => textContent!)

    // 2. Do one thing: pull at everything in sight, held or not, until there is nothing left to pull
    const heard: string[] = [said()!]
    for (const next of allOff(thing)) {
      for (const { dataset } of bits().filter(one => one.dataset.piece !== next && one.textContent!.includes(' on it') && !one.textContent!.includes('Nothing’s on it'))) {
        fireEvent.click(bit(dataset.piece!))
        heard.push(said()!)
      }
      if (bit(next))
        fireEvent.click(bit(next))
      heard.push(said()!)
    }

    // 3. Check: there was room for all of it, word for word
    expect(heard.length).toBeGreaterThan(thing.pieces.length)
    expect(heard.filter(words => !room.includes(words))).toEqual([])
  })

  it('is as you left it when you come back another day', () => {
    // 1. Set up: half of it off
    const off = allOff(toaster).slice(0, 3)

    // 2. Do one thing: open it again
    open('toaster', off)

    // 3. Check: it says so, and what was off is not there to press
    expect(said()).toBe(kerbWords.BACK_TO_IT)
    expect(bits().map(({ dataset }) => dataset.piece).filter(id => off.includes(id!))).toEqual([])
  })
})

describe('why it failed', () => {
  it('is asked once everything is off, and a wrong answer says what to look for and lets you pick again', () => {
    // 1. Set up: the toaster in bits, and the bit in the middle under the glass
    const { shown } = open('toaster', allOff(toaster))
    press('Look closer')
    const picks = apart.pickFrom(shown().save, toaster)
    const wrong = picks.find(id => id !== toaster.failed.how)!
    const before = shown().save

    // 2. Do one thing: pick a wrong one
    press(breakCalled(wrong).name)

    // 3. Check: kind words about that one, nothing lost, and all three still there to press
    expect(said()).toBe(kerbWords.notThat[wrong])
    expect(shown().save).toBe(before)
    expect(BREAKS.filter(({ name }) => screen.queryByRole('button', { name: new RegExp(`^${name}`) }))).toHaveLength(3)
  })

  it('puts the keyboard on the page, and not on the way back, when the question comes up', () => {
    // 1. Set up: the toaster in bits, and the keyboard on the button that looks closer
    open('toaster', allOff(toaster))
    const button = screen.getByRole('button', { name: 'Look closer' })
    button.focus()

    // 2. Do one thing: press it
    act(() => button.click())

    // 3. Check: another press of the same key would do nothing, and never go back to the bits
    expect(document.activeElement).toBe(screen.getByRole('dialog'))
  })

  it('can be answered with the arrows and A, like everything before it', () => {
    // 1. Set up: the toaster in bits, and the question asked
    const { shown, container } = open('toaster', allOff(toaster))
    press('Look closer')
    const lit = () => document.querySelector<HTMLElement>('.lf-why[data-chosen]')?.dataset.why
    const picks = apart.pickFrom(shown().save, toaster)

    // 2. Do one thing: go along with the arrow until it is on the right one, and press A
    const been = picks.map(() => {
      key('ArrowRight')
      return lit()
    })
    for (let turn = 0; turn < picks.length && lit() !== toaster.failed.how; turn++)
      key('ArrowRight')
    act(() => mainButton(container, LOOK_FIRST)!.click())

    // 3. Check: it went along all three from the first, it is the right answer, and the next A tidies up
    expect(been).toEqual(picks)
    expect(shown().save.apart.done).toEqual(['toaster'])
    expect(mainButton(container, LOOK_FIRST)?.textContent).toBe('Tidy up')
  })

  it('gives you its drawing and three for the jar when you are right, even if you close the page there and then', () => {
    // 1. Set up: the toaster in bits, and the question asked
    const { shown } = open('toaster', allOff(toaster))
    press('Look closer')

    // 2. Do one thing: pick the right one
    press(breakCalled(toaster.failed.how).name)

    // 3. Check: it is all in the save already, and the page says why it failed and what to use next time
    expect(shown().save).toMatchObject({ designs: ['toast-rack'], apart: { done: ['toaster'], off: [], jar: 3 } })
    expect(said()).toBe(kerbWords.rightAnswer(toaster, breakCalled(toaster.failed.how).name))
    screen.getByText(breakCalled(toaster.failed.how).next)
  })

  it.each(apart.THINGS.map(thing => [thing.id, thing] as const))('ends with the name of what it could make, and a way out, for %s', (id, thing) => {
    // 1. Set up: it in bits
    const { shown } = open(id, allOff(thing))

    // 2. Do one thing: look closer, say why, and tidy up
    press('Look closer')
    press(breakCalled(thing.failed.how).name)
    press('Tidy up')
    const kept = said()
    const picture = screen.getByTestId('kept').getAttribute('aria-label')
    press('Done')

    // 3. Check: the page named the thing, though nobody has drawn it yet, and then it closed
    expect(kept).toContain(thing.makes)
    expect(picture).toContain(thing.makes)
    expect(shown().page).toBeNull()
  })

  it('keeps perfectly still from beginning to end with steady lights, and moves without them', () => {
    // 1. Set up: how often the page asks for one more picture of something moving, from the first bit to the last page
    const next = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
    const goThrough = (isSteady: boolean) => {
      updatePrefs({ ...DEFAULTS, isSteady })
      open('toaster', allOff(toaster).slice(0, -1))
      next.mockClear()
      bits().forEach(one => fireEvent.click(one))
      press('Look closer')
      press(breakCalled(toaster.failed.how).name)
      press('Tidy up')
      cleanup()
      return next.mock.calls.length
    }

    // 2. Do one thing: go all the way through it each way
    const [moving, steady] = [goThrough(false), goThrough(true)]

    // 3. Check: some, and none at all
    expect(moving).toBeGreaterThan(0)
    expect(steady).toBe(0)
  })

  it('is not asked by a double tap on the last thing to come off, before you have seen what is under it', () => {
    // 1. Set up: the toaster with one thing left on it
    const pulls = allOff(toaster)
    const last = pulls.at(-1)!
    open('toaster', pulls.slice(0, -1))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const { left, top, width, height } = bit(last).style
    const at = { clientX: Number.parseFloat(left) + Number.parseFloat(width) / 2, clientY: Number.parseFloat(top) + Number.parseFloat(height) / 2, pointerId: 1 }

    // 2. Do one thing: tap it twice, as fast as you can
    for (let tap = 0; tap < 2; tap++) {
      fireEvent.pointerDown(screen.getByTestId('apart'), at)
      fireEvent.pointerUp(screen.getByTestId('apart'), at)
    }

    // 3. Check: it is off, it has had its say, and you are still looking at the lot of it
    expect(said()).toBe(toaster.pieces.find(({ id }) => id === last)!.says[0])
    expect(bits().map(({ dataset }) => dataset.piece)).toEqual([apart.FAILED])
  })

  it('keeps as much room for the question as for the answer, so the glass never moves', () => {
    // 1. Set up: the bee radio in bits, which has the most to say
    const radio = apart.thingCalled('bee-radio')!
    open('bee-radio', allOff(radio))
    const kept = () => new Set([...document.querySelectorAll('.lf-more p')].map(({ textContent }) => textContent).filter(Boolean))

    // 2. Do one thing: be asked, and then get it right
    press('Look closer')
    const asked = kept()
    press(breakCalled(radio.failed.how).name)
    const answered = kept()

    // 3. Check: there is room for the same words both times, with the longest answer and what to use next time among them
    expect(answered).toEqual(asked)
    expect([...asked]).toEqual(expect.arrayContaining([kerbWords.rightAnswer(radio, breakCalled(radio.failed.how).name), ...BREAKS.map(({ next }) => next)]))
  })

  it('can be opened by tapping the bit itself, as well as with the button', () => {
    // 1. Set up: the toaster in bits
    open('toaster', allOff(toaster))

    // 2. Do one thing: press the bit in the middle
    fireEvent.click(bit(apart.FAILED))

    // 3. Check: it is under the glass, and somebody who cannot see it is told how it looks
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain(breakCalled(toaster.failed.how).tell)
  })
})
