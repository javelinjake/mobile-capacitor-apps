import type { Grip, PrizeKind } from '../src/games'
import type { Fitted, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { caseToday, CLAW, CLAW_STARTS, dropClaw, gripOf, holdsOn, prizesToday, slideBy, slideTo, underTheClaw } from '../src/games'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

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
    fitted: { ...fitted('stall-pegs'), 'claw-finger': FINGERS[finger] },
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

    // 3. Check: a neat one best, the middle of a thing is always a better bet than the edge, and a spool is heavier than a duck
    expect(grips).toEqual<Grip[]>(['neat', 'fine', 'poor', 'poor'])
    expect((['neat', 'fine', 'poor'] as const).every(grip => holdsOn(grip, 'egg', true) > holdsOn(grip, 'egg', false))).toBe(true)
    expect(holdsOn('fine', 'finish', true)).toBe(holdsOn('fine', 'duck', true) - CLAW.slips.finish)
    expect(CLAW.slips.finish).toBeGreaterThan(CLAW.slips.duck)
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

  it('has a duck in the case about every other day, and a card on any day there is a board to pin it to', () => {
    // 1. Set up: two hundred days with the notice board on the high street, and what there would be to win without it
    const days = Array.from({ length: 200 }, (_, index) => arcade('neat', { day: 11 + index }))
    const kindsIn = (things: ReturnType<typeof caseToday>) => things.flatMap(({ prize }) => prize ? [prize.kind] : [])

    // 2. Do one thing: look in the case on each, and once more with no board
    const kinds = days.map(save => kindsIn(caseToday(village, save)))
    const withNone = kindsIn(caseToday(village, days[0]!, prizesToday(village, days[0]!, 'claw', false)))

    // 3. Check: ducks on some days and not on others, never two at once, and one card every day but the last
    const ducks = kinds.map(day => day.filter(kind => kind === 'duck').length)
    expect(Math.max(...ducks)).toBe(1)
    expect(ducks.filter(Boolean).length).toBeGreaterThan(70)
    expect(ducks.filter(Boolean).length).toBeLessThan(130)
    expect(kinds.filter(day => day.filter(kind => kind === 'card').length !== 1)).toEqual([])
    expect(withNone).not.toContain('card')
  })

  it('has an egg in place of a spool until you have a stall to use one for', () => {
    // 1. Set up: a day with a stall, and one in the first week, when nobody has lent you anything
    const [without, withOne] = [arcade('neat', { day: 5, fitted: { 'claw-finger': FINGERS.neat } }), arcade('neat')]

    // 2. Do one thing: look in the case
    const count = (save: Save, kind: PrizeKind) => caseToday(village, save).filter(({ prize }) => prize?.kind === kind).length
    const found = [without, withOne].map(save => [count(save, 'egg'), count(save, 'finish')])

    // 3. Check: as many things in it either way
    expect(found).toEqual([[CLAW.eggs + CLAW.finishes, 0], [CLAW.eggs, CLAW.finishes]])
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
    expect(again.map(({ save, came }) => [save, came])).toEqual([[won.save, 'floor'], [slipped.save, 'floor']])
    expect(again.map(({ save }, index) => save === [won, slipped][index]!.save)).toEqual([true, true])
    expect(dropClaw(village, { ...newSave(1), day: 12 }, [], CLAW_STARTS).came).toBe('floor')
  })

  it('says why it slipped only when that is so: the same day, it would have held over the middle, or with a neat finger', () => {
    // 1. Set up: five hundred villages with a finger that will do, dropped on the edge of something, and with a neat one, on the middle
    const seeds = Array.from({ length: 500 }, (_, seed) => seed)
    const dropped = (finger: keyof typeof FINGERS, seed: number, aside: number) => {
      const save = arcade(finger, { seed })
      const [thing] = prizesIn(save)
      return dropClaw(village, save, caseToday(village, save), { across: thing!.across + aside, back: thing!.back })
    }

    // 2. Do one thing: drop it in all of them
    const [edges, best] = [seeds.map(seed => dropped('fine', seed, 1)), seeds.map(seed => dropped('neat', seed, 0))]

    // 3. Check: what it says would have held does hold, every time, and with nothing to be done better it was only bad luck
    const because = (why: string) => seeds.filter(seed => edges[seed]!.why === why)
    expect(because('edge').length).toBeGreaterThan(20)
    expect(because('edge').filter(seed => dropped('fine', seed, 0).came !== 'won')).toEqual([])
    expect(because('finger').length).toBeGreaterThan(10)
    expect(because('finger').filter(seed => dropped('neat', seed, 1).came !== 'won')).toEqual([])
    expect(new Set(best.map(({ why }) => why))).toEqual(new Set([undefined, 'luck']))
  })
})
