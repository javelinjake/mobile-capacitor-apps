import type { Grip } from '../src/games'
import type { Fitted, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { caseToday, CLAW, CLAW_STARTS, dropClaw, gripOf, holdsOn, slideBy, slideTo, underTheClaw } from '../src/games'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { saveWith } from './save-with'

/** How the finger went in: neat, well enough, with a bit sticking out, and in the wrong plastic. */
const FINGERS: Record<'neat' | 'fine' | 'sticksOut' | 'droopy', Fitted> = {
  neat: { day: 10, plastic: 'TPU', pieces: 1, isNeat: true },
  fine: { day: 10, plastic: 'TPU', pieces: 1 },
  sticksOut: { day: 10, plastic: 'TPU', pieces: 1, mistake: 'sticks-out' },
  droopy: { day: 10, plastic: 'PLA', pieces: 1 },
}
function arcade(finger: keyof typeof FINGERS, changes: Partial<Save> = {}) {
  return saveWith({
    day: 12,
    fitted: { 'claw-finger': FINGERS[finger] },
    cracks: finger === 'droopy' ? [{ part: 'claw-finger', day: 15, since: 10 }] : [],
    ...changes,
  })
}
/** Everything in the case that you could win. */
const prizesIn = (save: Save) => caseToday(village, save).filter(({ prize }) => prize)

describe('the claw', () => {
  it('holds more often with a neat finger than with a droopy one, over a thousand goes with the same dice', () => {
    // 1. Set up: a thousand villages, and the same claw in each with a finger that is neat, one that will do and one that droops
    const seeds = Array.from({ length: 1000 }, (_, seed) => seed)
    const holds = (finger: keyof typeof FINGERS) => seeds.map((seed) => {
      const save = arcade(finger, { seed })
      const things = caseToday(village, save)
      return dropClaw(village, save, things, prizesIn(save)[0]!).came === 'won'
    })

    // 2. Do one thing: drop it on the same thing in all of them
    const [neat, fine, droopy] = [holds('neat'), holds('fine'), holds('droopy')]

    // 3. Check: more, and more again, and there is no village where the worse finger did better
    const count = (goes: boolean[]) => goes.filter(Boolean).length
    expect(count(neat)).toBeGreaterThan(count(fine) + 100)
    expect(count(fine)).toBeGreaterThan(count(droopy) + 100)
    expect(count(droopy)).toBeGreaterThan(200)
    expect(seeds.filter(seed => (droopy[seed] && !fine[seed]) || (fine[seed] && !neat[seed]))).toEqual([])
  })

  it('grips as well as the finger you fitted, and anything wrong with it that you can see makes it poor', () => {
    // 1. Set up: the four sorts of finger
    const saves = [arcade('neat'), arcade('fine'), arcade('sticksOut'), arcade('droopy')]

    // 2. Do one thing: ask how each grips
    const grips = saves.map(save => gripOf(village, save))

    // 3. Check: a neat one best, and the middle of a thing is always a better bet than the edge
    expect(grips).toEqual<Grip[]>(['neat', 'fine', 'poor', 'poor'])
    expect((['neat', 'fine', 'poor'] as const).every(grip => holdsOn(grip, 'egg', true) > holdsOn(grip, 'egg', false))).toBe(true)
  })

  it('goes as far as the glass in every direction, and says what it is over', () => {
    // 1. Set up: a claw by the chute, and one thing in the case
    const things = [{ prize: { kind: 'egg' } as const, across: 5, back: 1 }]

    // 2. Do one thing: slide it past the end each way, and look down from five places
    const corner = slideTo(CLAW_STARTS, { across: 99, back: 99 })
    const under = [3, 4, 5, 6, 7].map(across => underTheClaw(things, { across, back: 1 })?.isMiddle ?? null)

    // 3. Check: it stops, and stays the very same when it cannot move. Right over it is the middle, and one off is the edge
    expect(corner).toEqual({ across: CLAW.across - 1, back: CLAW.back - 1 })
    expect(slideBy(corner, { across: 1 })).toBe(corner)
    expect(under).toEqual([null, false, true, false, null])
    expect(underTheClaw(things, { across: 5, back: 0 })).toBeNull()
  })

  it('has other things in the case tomorrow, and the same ones however often you look today', () => {
    // 1. Set up: a fortnight of days
    const days = Array.from({ length: 14 }, (_, index) => arcade('neat', { day: 11 + index }))

    // 2. Do one thing: look in the case on each, twice
    const cases = days.map(save => JSON.stringify(caseToday(village, save)))
    const again = days.map(save => JSON.stringify(caseToday(village, save)))

    // 3. Check: the same the second time, hardly two days alike, and the bear in his corner every day
    expect(again).toEqual(cases)
    expect(new Set(cases).size).toBeGreaterThan(12)
    expect(days.every(save => caseToday(village, save).some(({ prize, across, back }) => !prize && across === CLAW.bear[0] && back === CLAW.bear[1]))).toBe(true)
  })

  it('does not count bare floor or the bear as your go', () => {
    // 1. Set up: a case with a bear in it
    const save = arcade('neat')
    const things = caseToday(village, save)
    const [across, back] = CLAW.bear

    // 2. Do one thing: drop it on nothing, and then on him
    const [floor, bear] = [dropClaw(village, save, things, CLAW_STARTS), dropClaw(village, save, things, { across, back })]

    // 3. Check: nothing has changed either time, so you still have today's go
    expect([floor.came, bear.came]).toEqual(['floor', 'bear'])
    expect([floor.save, bear.save]).toEqual([save, save])
    expect(floor.save).toBe(save)
  })

  it('settles it as the claw goes down, and it is over whether it held on or not', () => {
    // 1. Set up: the same save with dice that hold and dice that do not
    const drops = Array.from({ length: 60 }, (_, seed) => {
      const save = arcade('fine', { seed })
      return dropClaw(village, save, caseToday(village, save), prizesIn(save)[0]!)
    })

    // 2. Do one thing: drop it again, once each way
    const [won, slipped] = [drops.find(({ came }) => came === 'won')!, drops.find(({ came }) => came === 'slipped')!]
    const again = [won, slipped].map(({ save }) => dropClaw(village, save, caseToday(village, save), prizesIn(save)[0]!))

    // 3. Check: what came of it is on the save, and there is not another go in it today
    expect(won.save.goes.claw).toEqual({ day: 12, tries: 1, won: won.thing!.prize!.kind })
    expect(slipped.save.goes.claw).toEqual({ day: 12, tries: 1, won: 'nothing' })
    expect(again.map(({ save }) => save)).toEqual([won.save, slipped.save])
    expect(dropClaw(village, { ...newSave(1), day: 12 }, [], CLAW_STARTS).came).toBe('floor')
  })
})
