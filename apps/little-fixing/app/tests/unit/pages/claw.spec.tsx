import type { InCase, Save } from '@ld/little-fixing-core'
import type { MockInstance } from 'vitest'
import { caseToday, CLAW, CLAW_STARTS, dropClaw, DUCKS, find, isWorking, slideBy, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TAKES } from '@/features/pier-games/claw/drop'
import { onTheFloor, planCase } from '@/features/pier-games/claw/plan'
import { clawSaying, GRIPS, LONGEST_CLAW, thingIs } from '@/features/pier-games/words'
import { haptics } from '@/lib/feedback'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { sound } from '@/lib/sound'
import { FingerEvent } from '../finger'
import { openPage } from '../page'

let tick: MockInstance<typeof haptics.tick>
let buzz: MockInstance<typeof haptics.buzz>
let play: MockInstance<typeof sound.play>
beforeEach(() => {
  vi.stubGlobal('PointerEvent', FingerEvent)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  tick = vi.spyOn(haptics, 'tick').mockImplementation(() => {})
  buzz = vi.spyOn(haptics, 'buzz').mockImplementation(() => {})
  play = vi.spyOn(sound, 'play').mockImplementation(() => {})
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const FINGER = 'claw-finger'
const finger = (came: Partial<Save['fitted'][string]> = {}) => ({ [FINGER]: { day: 1, plastic: find(village, FINGER).plastic, pieces: 1, ...came } })
/** At the case, with today's go still to be had. */
const atTheCase = (patch: Partial<Save> = {}) => openPage({ kind: 'claw' }, { save: { day: 20, minute: 12 * 60, fitted: finger({ isNeat: true }), ...patch } })

const said = () => screen.getByRole('status').textContent
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
function key(name: string, times = 1) {
  for (let time = 0; time < times; time++)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'The claw' }), { key: name })
}
/** By the arrow keys, from where the claw begins. */
function goOver({ across, back }: Pick<InCase, 'across' | 'back'>) {
  key('ArrowRight', across)
  key('ArrowUp', back)
}
const heard = (name: string) => play.mock.calls.filter(([what]) => what === name).length
function wait(ms: number) {
  for (let gone = 0; gone < ms; gone += 50)
    act(() => vi.advanceTimersByTime(50))
}
const prizes = (save: Save) => caseToday(village, save).filter(({ prize }) => prize)
const bear = (save: Save) => caseToday(village, save).find(({ prize }) => !prize)!

describe('the claw', () => {
  it('says what to do until you touch it, and then what it is over: a square for each press of an arrow, as far as the glass', () => {
    // 1. Set up: the claw by the chute
    atTheCase()
    const first = said()

    // 2. Do one thing: go along one, and then as hard as you can into the far corner
    key('ArrowRight')
    const second = said()
    key('ArrowRight', 30)
    const third = said()
    key('ArrowUp', 30)
    const isAtTheEnd = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true'

    // 3. Check: it said where it was each time, and it is still inside
    expect([first, second]).toEqual(['Slide it over something you like, and drop it. You get one go a day.', 'Over bare floor, 1 along, at the front.'])
    expect(third).toBe(`Over bare floor, ${CLAW.across - 1} along, at the front.`)
    expect(['Left', 'Right', 'Further back', 'Nearer'].map(isAtTheEnd)).toEqual([false, true, true, false])
  })

  it('tells a screen reader where everything in the case is, and is right about it', () => {
    // 1. Set up: the case, and the list of what is in it
    const { shown } = atTheCase()
    const [thing] = prizes(shown().save)
    const list = within(screen.getByText(/^In the case today/).parentElement!).getAllByRole('listitem').map(({ textContent }) => textContent)

    // 2. Do one thing: go to where it says one of them is
    goOver(thing!)

    // 3. Check: everything is on the list, bear and all, and that one is right under the claw
    expect(list).toHaveLength(caseToday(village, shown().save).length)
    expect(list.some(entry => entry!.startsWith('the bear, '))).toBe(true)
    expect(said()).toBe(`Over ${thingIs(thing!)}. Right in the middle.`)
  })

  it('goes to anything on that list in one press, as far as anybody with a thumb on the glass', () => {
    // 1. Set up: the case, and the thing furthest from the chute
    const { shown } = atTheCase()
    const furthest = prizes(shown().save).reduce((far, thing) => thing.across + thing.back > far.across + far.back ? thing : far)

    // 2. Do one thing: press it on the list
    press(`${thingIs(furthest)}, ${furthest.across} along, ${['at the front', 'in the middle row', 'at the back'][furthest.back]}`)

    // 3. Check: right over it, with nothing dropped
    expect(said()).toBe(`Over ${thingIs(furthest)}. Right in the middle.`)
    expect(shown().save.goes).toEqual({})
  })

  it('tells you when it slipped because of the edge or the finger, so there is something to do about it tomorrow', () => {
    // 1. Set up: for each reason there is, the first day the rules give it, with a finger that will do and the claw over an edge
    const over = (thing: InCase) => slideBy(thing, { across: 1 })
    const find = (why: string) => Array.from({ length: 200 }, (_, index) => 20 + index).find((day) => {
      const { save } = atTheCase({ day, fitted: finger({ plastic: 'PLA' }) }).shown()
      cleanup()
      return dropClaw(village, save, caseToday(village, save), over(prizes(save)[0]!)).why === why
    })!

    // 2. Do one thing: drop it on each of those days
    const words = ['edge', 'finger', 'luck'].map((why) => {
      const { shown } = atTheCase({ day: find(why), fitted: finger({ plastic: 'PLA' }) })
      goOver(over(prizes(shown().save)[0]!))
      press('Drop it')
      wait(TAKES.slipped + 100)
      const line = said()
      cleanup()
      return line
    })

    // 3. Check: the middle, a neater finger, and neither
    expect(words[0]).toContain('The middle would have held.')
    expect(words[1]).toContain('A neater finger would have held on.')
    expect(words[2]).toMatch(/^It had it\. It really had it\./)
  })

  it('does not leave a keyboard or a screen reader nowhere when what it was on goes', () => {
    // 1. Set up: somebody on the way out, and somebody on the list at the very thing they are about to win, on a day it holds
    const day = Array.from({ length: 200 }, (_, index) => 20 + index).find((day) => {
      const { save } = atTheCase({ day }).shown()
      cleanup()
      return dropClaw(village, save, caseToday(village, save), prizes(save)[0]!).came === 'won'
    })!
    const goes = [() => screen.getByRole('button', { name: 'Not now' }), (thing: InCase) => screen.getByRole('button', { name: new RegExp(`, ${thing.across} along, ${['at the front', 'in the middle row', 'at the back'][thing.back]}$`) })]

    // 2. Do one thing: drop it from each, and wait for it to come up
    const ends = goes.map((at) => {
      const { shown } = atTheCase({ day })
      const thing = prizes(shown().save)[0]!
      goOver(thing)
      at(thing).focus()
      press('Drop it')
      wait(TAKES.won + 1200)
      const isOnIt = document.activeElement === screen.getByRole('button', { name: 'Step back' })
      cleanup()
      return isOnIt
    })

    // 3. Check: both on the button that is still there
    expect(ends).toEqual([true, true])
  })

  it('settles what comes of it the moment you drop it, and tells you once you have seen it', () => {
    // 1. Set up: the claw over the middle of something, and what the rules say will come of it
    const { shown } = atTheCase()
    const { save } = shown()
    const [thing] = prizes(save)
    const comes = dropClaw(village, save, caseToday(village, save), thing!)
    goOver(thing!)

    // 2. Do one thing: drop it
    press('Drop it')
    const [kept, going] = [shown().save.goes, said()]
    wait(TAKES[comes.came as 'won'] + 100)

    // 3. Check: kept at once, nothing given away while it was still on its way, and the same thing at the end of it
    expect(kept).toEqual(comes.save.goes)
    expect(going).toBe('Down it goes.')
    expect(said()).toMatch(comes.came === 'won' ? /^It held on! / : /slipped\./)
  })

  it('does not count bare floor or the bear as a go', () => {
    // 1. Set up: at the case
    const { shown } = atTheCase()

    // 2. Do one thing: drop it on nothing, and then on the bear
    press('Drop it')
    wait(TAKES.floor + 100)
    const air = said()
    goOver(bear(shown().save))
    const over = said()
    press('Drop it')
    wait(TAKES.bear + 100)

    // 3. Check: it says so both times, it had said he is not a prize, and today's go has not been touched
    expect(air).toMatch(/That wasn’t a go\. Have another\.$/)
    expect(over).toBe('Over the bear. He isn’t a prize. He lives here.')
    expect(said()).toMatch(/put him back\. That wasn’t a go\.$/)
    expect(shown().save.goes).toEqual({})
    expect(screen.getByRole('button', { name: 'Drop it' }).getAttribute('aria-disabled')).toBeNull()
  })

  it('loses nothing if you close it while the claw is still coming up', () => {
    // 1. Set up: over something, on a day the rules say it holds on
    const day = [20, 21, 22, 23].find((candidate) => {
      const { save } = atTheCase({ day: candidate }).shown()
      cleanup()
      return dropClaw(village, save, caseToday(village, save), prizes(save)[0]!).came === 'won'
    })!
    const { shown } = atTheCase({ day })
    goOver(prizes(shown().save)[0]!)

    // 2. Do one thing: drop it, and leave half a second later
    press('Drop it')
    wait(500)
    press('Not now')

    // 3. Check: it is yours, the go is over, and somebody says something about it
    expect(shown().page).toBeNull()
    expect(shown().save.goes.claw).toMatchObject({ day, tries: 1 })
    expect(shown().save.goes.claw!.won).not.toBe('nothing')
    expect(shown().line).not.toBeNull()
  })

  it('goes to whatever you tap, and slides along under a thumb, and only the tap can be felt', () => {
    // 1. Set up: where something is on the glass, on a phone two points to a pixel
    const { shown } = atTheCase()
    const [thing] = prizes(shown().save)
    const plan = planCase(187, 210)
    const { x, y } = onTheFloor(plan, thing!)
    const glass = screen.getByTestId('case')
    const at = (left: number, top: number) => ({ pointerId: 1, clientX: left, clientY: top })

    // 2. Do one thing: tap it, and then drag two squares to the right and one back
    fireEvent.pointerDown(glass, at(x * 2, (y - 6) * 2))
    fireEvent.pointerUp(glass, at(x * 2, (y - 6) * 2))
    const tapped = said()
    const ticks = tick.mock.calls.length
    fireEvent.pointerDown(glass, at(100, 100))
    fireEvent.pointerMove(glass, at(100 + plan.cell * 2, 100))
    fireEvent.pointerMove(glass, at(100 + plan.cell * 2 * 2, 100))
    fireEvent.pointerUp(glass, at(100 + plan.cell * 2 * 2, 100))
    const dragged = said()

    // 3. Check: right over what you tapped, then somewhere else, with a sound for every square and one tick in all
    expect(tapped).toBe(`Over ${thingIs(thing!)}. Right in the middle.`)
    expect(dragged).not.toBe(tapped)
    expect(heard('claw-step')).toBeGreaterThanOrEqual(3)
    expect([ticks, tick.mock.calls.length, buzz.mock.calls.length]).toEqual([1, 1, 0])
  })

  it('goes on along while you hold a button, and ticks for the press and not for the rest', () => {
    // 1. Set up: a thumb on the button that goes right
    atTheCase()
    const right = screen.getByRole('button', { name: 'Right' })

    // 2. Do one thing: hold it for a second, and let go
    fireEvent.pointerDown(right, { pointerId: 1 })
    wait(1000)
    fireEvent.pointerUp(right, { pointerId: 1 })
    const [along, ticks] = [heard('claw-step'), tick.mock.calls.length]
    wait(1000)

    // 3. Check: several squares, one tick, and it stopped when you did
    expect(along).toBeGreaterThanOrEqual(4)
    expect(ticks).toBe(1)
    expect(heard('claw-step')).toBe(along)
  })

  it('waits as long as you like, with nothing running while it hangs still', () => {
    // 1. Set up: a claw that has stopped swinging
    const { shown } = atTheCase()
    key('ArrowRight', 3)
    wait(6000)
    const [before, save] = [said(), shown().save]
    const frames = vi.spyOn(window, 'requestAnimationFrame')

    // 2. Do one thing: go away and make some tea
    wait(60_000)

    // 3. Check: just as you left it, and the phone has not drawn a thing
    expect(said()).toBe(before)
    expect(shown().save).toBe(save)
    expect(frames).not.toHaveBeenCalled()
  })

  it('goes straight to the end of it for anybody who has asked for steady lights', () => {
    // 1. Set up: Steady lights, and the claw over something
    updatePrefs({ isSteady: true })
    const { shown } = atTheCase()
    const frames = vi.spyOn(window, 'requestAnimationFrame')
    goOver(prizes(shown().save)[0]!)

    // 2. Do one thing: drop it
    press('Drop it')

    // 3. Check: it has already happened, and nothing moved to show it
    expect(said()).toMatch(/^It held on!|slipped\./)
    expect(frames).not.toHaveBeenCalled()
  })

  it('says how well it will hold before you drop it, by how the finger went in', () => {
    // 1. Set up: a neat finger, one that will do, and one that snapped and was tied on with string
    const fingers = [finger({ isNeat: true }), finger({ plastic: 'PLA' }), finger({ mistake: 'snapped' })]

    // 2. Do one thing: go up to the case with each
    const words = fingers.map((fitted) => {
      const { shown } = atTheCase({ fitted })
      const isOpen = isWorking(village, shown().save, 'claw')
      const line = Object.values(GRIPS).find(grip => screen.queryAllByText(grip).some(({ className }) => className !== 'invisible'))
      cleanup()
      return isOpen && line
    })

    // 3. Check: three different things
    expect(words).toEqual([GRIPS.neat, GRIPS.fine, GRIPS.poor])
  })

  it('never says more than there is room for', () => {
    // 1. Set up: everything that is ever in the case
    const things: InCase[] = [
      ...DUCKS.map(({ id }) => ({ ...CLAW_STARTS, prize: { kind: 'duck' as const, duck: id } })),
      ...village.finishes.map(({ id }) => ({ ...CLAW_STARTS, prize: { kind: 'finish' as const, finish: id } })),
      { ...CLAW_STARTS, prize: { kind: 'egg' } },
      { ...CLAW_STARTS, prize: null },
    ]

    // 2. Do one thing: hang over the middle and the edge of each, win it, and see every other end there is
    const over = things.flatMap(thing => [true, false].map(isMiddle => clawSaying(null, thing, { thing, isMiddle })))
    const ends = things.flatMap(thing => (['start', 'won', 'floor', 'bear', 'edge', 'finger', 'luck', 'going'] as const).map(came => clawSaying(came, thing, { thing, isMiddle: true })))

    // 3. Check: nothing is longer than the room that is kept
    expect([...over, ...ends].filter(words => words.length > LONGEST_CLAW.length)).toEqual([])
  })
})
