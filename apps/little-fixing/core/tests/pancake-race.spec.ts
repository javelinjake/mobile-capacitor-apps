import type { Flip } from '../src/games/pancake-race'
import { describe, expect, it } from 'vitest'
import { newSave } from '../src'
import { caught, courseFor, fieldOf, flipped, gripOf, howItWent, landsOn, OBSTACLES, placeOf, RIVALS, slackOf, wentOff } from '../src/games/pancake-race'
import { LANDS_ON, obstacleWords } from '../src/story/big-days'

/** Shrove Tuesday, in the first year and the ones after. */
const DAY = 65
const YEAR = 84
const onDay = (seed: number, year = 1) => ({ ...newSave(seed), day: DAY + (year - 1) * YEAR })
const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1)
const idsIn = (seed: number, year = 1) => courseFor(onDay(seed, year)).map(({ obstacle }) => obstacle)

/** Round the whole course, getting these ones wrong. */
function round(grip: 'grip-thick' | 'grip-thin', wrong: readonly number[]): Flip[] {
  const flips: Flip[] = []
  for (let mark = 0; mark < 5; mark++)
    flips.push(flipped(grip, !wrong.includes(mark), flips))
  return flips
}

describe('the course', () => {
  it('has five marks with something different at each, and always some of both sorts', () => {
    // 1. Set up: forty villages, on the day
    const courses = SEEDS.map(seed => courseFor(onDay(seed)))

    // 2. Do one thing: count what each asks for
    const counted = courses.map(course => ({ different: new Set(course.map(({ obstacle }) => obstacle)).size, lows: course.filter(({ wants }) => wants === 'low').length }))

    // 3. Check: five things, and two or three of them want it low
    expect(counted.every(({ different }) => different === 5)).toBe(true)
    expect(counted.every(({ lows }) => lows === 2 || lows === 3)).toBe(true)
  })

  it('is the same however often you ask, and has the three that were left out in it the next year', () => {
    // 1. Set up: this year’s and next year’s, in forty villages
    const both = SEEDS.map(seed => [idsIn(seed, 1), idsIn(seed, 2)] as const)

    // 2. Do one thing: see what next year has that this year did not
    const fresh = both.map(([now, next]) => next.filter(id => !now.includes(id)).length)

    // 3. Check: exactly three of the five are new, which is all there are, and asking twice changes nothing
    expect(fresh.every(count => count === 3)).toBe(true)
    expect(idsIn(7)).toEqual(idsIn(7))
  })

  it('has everything there is in it, inside two years', () => {
    // 1. Set up: two years running, in forty villages
    // 2. Do one thing: put both years together
    const seen = SEEDS.map(seed => new Set([...idsIn(seed, 1), ...idsIn(seed, 2)]).size)

    // 3. Check: all eight, every time, and something to say about each
    expect(seen.every(count => count === OBSTACLES.length)).toBe(true)
    expect(Object.keys(obstacleWords).sort()).toEqual([...OBSTACLES].sort())
  })

  it('has everybody but Marta drop one somewhere', () => {
    // 1. Set up: a course
    const course = courseFor(onDay(3))

    // 2. Do one thing: see who drops theirs on the way round
    const dropped = course.flatMap(({ drops }) => drops ?? [])

    // 3. Check: each of the four, once, and not her
    expect(dropped.sort()).toEqual([...RIVALS].sort())
    expect(dropped).not.toContain('Marta')
  })

  it('does not have them all drop theirs where they dropped it last year', () => {
    // 1. Set up: forty villages, this year and next
    const dropsIn = (seed: number, year: number) => courseFor(onDay(seed, year)).map(({ drops }) => drops).join()

    // 2. Do one thing: see who drops one at which mark, both times
    const changed = SEEDS.filter(seed => dropsIn(seed, 1) !== dropsIn(seed, 2))

    // 3. Check: it is a different race nearly everywhere
    expect(changed.length).toBeGreaterThan(SEEDS.length * 0.9)
  })
})

describe('a flip', () => {
  it('comes off the first time it ought not to with a thick grip, but not the second', () => {
    // 1. Set up: a thick grip and a thin one
    // 2. Do one thing: get the first two wrong with each
    const [thick, thin] = [round('grip-thick', [0, 1]), round('grip-thin', [0, 1])]

    // 3. Check: the thick one hangs on once, and the thin one never does
    expect(thick.slice(0, 2)).toEqual(['held', 'dropped'])
    expect(thin.slice(0, 2)).toEqual(['dropped', 'dropped'])
  })

  it('is in the pan you printed the grip for, and the one you are lent is a thick one', () => {
    // 1. Set up: somebody with each of the two, and somebody with neither
    const brought = ['grip-thin', 'grip-thick', null]

    // 2. Do one thing: see what each of them is holding
    const grips = brought.map(gripOf)

    // 3. Check: their own, and Bex’s
    expect(grips).toEqual(['grip-thin', 'grip-thick', 'grip-thick'])
  })

  it('is caught by a hand that is nearly right, and a thick grip is more easily pleased', () => {
    // 1. Set up: a hand that is a little late, by more than a thin grip likes
    const late = (slackOf('grip-thin') + slackOf('grip-thick')) / 2

    // 2. Do one thing: catch with each
    const [thick, thin] = [caught('grip-thick', late), caught('grip-thin', late)]

    // 3. Check: one has it and the other has not
    expect([thick, thin]).toEqual(['in', 'out'])
    expect(caught('grip-thin', 0)).toBe('in')
  })

  it('is not lost by being much too keen', () => {
    // 1. Set up: a pancake that has only just gone up
    // 2. Do one thing: put the pan out a whole second early
    const keen = caught('grip-thick', -1)

    // 3. Check: that is not a drop, only a wave of the pan
    expect(keen).toBe('too-soon')
  })
})

describe('how it goes', () => {
  it('is second for anybody who only gets one wrong, whichever grip they printed, running or walking', () => {
    // 1. Set up: every way of getting round with one mistake in it
    const goes = (['grip-thick', 'grip-thin'] as const).flatMap(grip => (['run', 'walk'] as const).flatMap(pace => [0, 1, 2, 3, 4].map(wrong => ({ grip, pace, flips: round(grip, [wrong]) }))))

    // 2. Do one thing: finish
    const went = goes.map(({ grip, pace, flips }) => howItWent(grip, pace, flips))

    // 3. Check: as good as it gets, every time
    expect(new Set(went)).toEqual(new Set(['second']))
  })

  it('gives somebody running with the thin grip time to go back for two, and somebody walking with it time for one', () => {
    // 1. Set up: two dropped, with the grip that never hangs on
    const flips = round('grip-thin', [1, 3])

    // 2. Do one thing: finish, at a run and at a walk
    const went = (['run', 'walk'] as const).map(pace => howItWent('grip-thin', pace, flips))

    // 3. Check: it is the running that makes up for it
    expect(went).toEqual(['second', 'third'])
  })

  it('never lets anybody beat Marta', () => {
    // 1. Set up: a perfect round with the quick grip
    const flips = round('grip-thin', [])

    // 2. Do one thing: finish, at a run
    const place = placeOf(howItWent('grip-thin', 'run', flips))

    // 3. Check: second out of six
    expect(place).toBe(2)
  })

  it('puts Marta in front of everybody, and you wherever you have got to', () => {
    // 1. Set up: a village on the day
    const save = onDay(5)

    // 2. Do one thing: line everybody up with you second, and with you last
    const [second, last] = [fieldOf(save, 2), fieldOf(save, 6)]

    // 3. Check: six of them, her first, and you in your place
    expect([second.length, last.length]).toEqual([6, 6])
    expect([second[0], last[0]]).toEqual(['Marta', 'Marta'])
    expect([second.indexOf(null), last.indexOf(null)]).toEqual([1, 5])
  })

  it('gets worse with every one you drop, and dropping them all is last', () => {
    // 1. Set up: a walk round with none wrong, then one, and so on
    const wrongs = [0, 1, 2, 3, 4, 5].map(count => Array.from({ length: count }, (_, index) => index))

    // 2. Do one thing: finish each of them with the grip that Bex lends you
    const places = wrongs.map(wrong => placeOf(howItWent('grip-thick', 'walk', round('grip-thick', wrong))))

    // 3. Check: never better for being worse, and last at the end of it
    expect(places).toEqual([...places].sort((one, other) => one - other))
    expect(places[0]).toBe(2)
    expect(places.at(-1)).toBe(6)
  })

  it('is not second for somebody who flips one and goes home', () => {
    // 1. Set up: one good flip, and four good ones
    const [one, four] = [round('grip-thick', []).slice(0, 1), round('grip-thick', []).slice(0, 4)]

    // 2. Do one thing: wander off
    const went = [one, four].map(flips => placeOf(wentOff('grip-thick', 'walk', flips)))

    // 3. Check: last, which is the one with the bowl, and then nearly as good as staying
    expect(went).toEqual([6, 3])
  })

  it('has yours come down on somebody else’s head every year', () => {
    // 1. Set up: five years of it in one village
    const years = [1, 2, 3, 4, 5].map(year => onDay(11, year))

    // 2. Do one thing: throw one up at the end of each
    const heads = years.map(save => landsOn(save, LANDS_ON.length))

    // 3. Check: five different people
    expect(new Set(heads).size).toBe(5)
  })
})
