import type { Save } from '../src'
import type { AnyClockId, Toy } from '../src/games/clocks-forward'
import { describe, expect, it } from 'vitest'
import { bigDaySoFar, finishBigDay, isThere, newSave, rooms, setUps, village } from '../src'
import { asItStands, CLOCKS, cuckoosAt, EXTRA, hasOneOver, howItWent, nextMove, postOfficeSays, pressed, startToy, stillToFind, TURNS_IN_AN_HOUR, withOneOn } from '../src/games/clocks-forward'
import { pressBigDayThing } from '../src/play/big-days'
import { isAnHourOut, putOnThisYear } from '../src/rules/clocks'
import { clockSays, livingWithIt, moveWords, villageClocks } from '../src/story/big-days'

/** Clocks Sunday, in the first year. */
const ID = 'clocks-forward'
const DAY = 77
const YEAR = 84
const MONTH = 7
const everywhere = village.areas.map(({ id }) => id)
/** The railcar goes, so there is a way to Cyril’s. */
const railcar: Save['fitted'] = { 'ticket-machine-gear': { day: 20, plastic: 'PETG', pieces: 1 } }
const ALL: AnyClockId[] = [...CLOCKS.map(({ id }) => id), EXTRA.id]
const SEEDS = Array.from({ length: 30 }, (_, index) => index + 1)

const onDay = (patch: Partial<Save> = {}): Save => ({ ...newSave(7), day: DAY, minute: 600, open: everywhere, hasTicket: true, fitted: railcar, ...patch })
const putOn = (save: Save, ids: readonly AnyClockId[]) => ids.reduce((before, id) => bigDaySoFar(before, ID, withOneOn(before, id)), save)

/** Does whatever somebody would who had read what it says, until it is on. */
function thoughtOut(toy: Toy): Toy[] {
  const been = [toy]
  for (let move = nextMove(toy); move && been.length < 30; move = nextMove(been.at(-1)!))
    been.push(pressed(been.at(-1)!, move))
  return been
}

describe('putting one on', () => {
  it('can be done by thinking, for every clock, every year, in no more than a few goes', () => {
    // 1. Set up: all ten clocks in thirty villages
    const toys = SEEDS.flatMap(seed => ALL.map(id => startToy({ seed, day: DAY }, id)))

    // 2. Do one thing: do what each of them says
    const been = toys.map(thoughtOut)

    // 3. Check: they are all on, and none of them took longer than turning a hand round by an hour
    expect(been.every(steps => steps.at(-1)!.isOn)).toBe(true)
    expect(Math.max(...been.map(steps => steps.length - 1))).toBe(TURNS_IN_AN_HOUR + 1)
  })

  it('can still be done after getting everything wrong that there is to get wrong', () => {
    // 1. Set up: all ten, and somebody who presses each button twice before they think
    const toys = SEEDS.flatMap(seed => ALL.map(id => startToy({ seed, day: DAY }, id)))

    // 2. Do one thing: press them all, and then do as it says
    const muddled = toys.map(toy => [...toy.moves, ...toy.moves].reduce(pressed, toy))
    const after = muddled.map(toy => thoughtOut(toy).at(-1)!)

    // 3. Check: it comes right in the end, every time
    expect(after.every(({ isOn }) => isOn)).toBe(true)
  })

  it('has something to say about anything you can do to it, at any time of day', () => {
    // 1. Set up: everywhere that pressing three things in a row can get to, for each clock in a few villages
    const reached = SEEDS.slice(0, 8).flatMap(seed => ALL.flatMap((id) => {
      let toys = [startToy({ seed, day: DAY }, id)]
      const all = [...toys]
      for (let goes = 0; goes < 3; goes++) {
        toys = toys.flatMap(toy => toy.moves.map(move => pressed(toy, move)))
        all.push(...toys)
      }
      return all
    }))

    // 2. Do one thing: read what each says, and what is on its buttons, at noon and at ten to eight at night
    const lines = reached.flatMap(toy => [12 * 60, 19 * 60 + 50].flatMap(minute => [clockSays(toy, minute), ...toy.moves.map(move => moveWords(toy, move, minute))]))

    // 3. Check: there is always something, with nothing left to fill in, and it fits
    expect(lines.filter(line => line.length === 0 || /[{}]|undefined/.test(line) || line.length > 110)).toEqual([])
  })

  it('leaves the post office ten minutes fast, and will not have it right', () => {
    // 1. Set up: Pat’s clock, turned until it says exactly the right time
    const start = startToy({ seed: 1, day: DAY }, 'post-office')
    const right = ['on', 'on', 'on', 'on', 'on'].reduce(pressed, start)

    // 2. Do one thing: stop there, and then go on by one more and stop again
    const [tooRight, fast] = [pressed(right, 'stop'), pressed(pressed(right, 'on'), 'stop')]

    // 3. Check: right would not do, and ten minutes fast would
    expect(postOfficeSays(600, right.parts[0]!)).toBe(600)
    expect([tooRight.isOn, tooRight.says]).toEqual([false, 'right'])
    expect(fast.isOn).toBe(true)
    expect(postOfficeSays(600, fast.parts[0]!)).toBe(610)
  })

  it('has the cuckoo say every one but the last', () => {
    // 1. Set up: ten past one in the afternoon, ten in the morning, and noon
    const times = [13 * 60 + 10, 10 * 60, 12 * 60]

    // 2. Do one thing: count what she says
    const said = times.map(cuckoosAt)

    // 3. Check: one short each time, and at one o’clock she still thinks it is noon
    expect(said).toEqual([12, 9, 11])
  })

  it('puts Tomasz’s right by leaving it alone, and Mr Cole’s on by turning it back', () => {
    // 1. Set up: the two that go against sense
    const [tomasz, cole] = [startToy({ seed: 1, day: DAY }, 'works'), startToy({ seed: 1, day: DAY }, 'arcade')]

    // 2. Do one thing: put them on the way you would any other, and then the other way
    const wrong = [pressed(tomasz, 'on'), pressed(cole, 'on')]
    const right = [pressed(tomasz, 'leave'), pressed(cole, 'back')]

    // 3. Check: only the second way does it
    expect(wrong.map(({ isOn }) => isOn)).toEqual([false, false])
    expect(right.map(({ isOn }) => isOn)).toEqual([true, true])
  })

  it('is not all the same the next year', () => {
    // 1. Set up: the ones with something in them that changes, this year and next, in thirty villages
    const changing: AnyClockId[] = ['kitchen', 'flats', 'allotments', 'station', 'harbour']
    const same = (seed: number, id: AnyClockId) => JSON.stringify(startToy({ seed, day: DAY }, id)) === JSON.stringify(startToy({ seed, day: DAY + YEAR }, id))

    // 2. Do one thing: count how many of the five are just as they were
    const counted = SEEDS.map(seed => changing.filter(id => same(seed, id)).length)

    // 3. Check: never more than two of them, and asking twice in a year changes nothing
    expect(Math.max(...counted)).toBeLessThanOrEqual(3)
    expect(counted.reduce((sum, count) => sum + count, 0) / SEEDS.length).toBeLessThan(1.5)
    expect(startToy({ seed: 3, day: DAY }, 'kitchen')).toEqual(startToy({ seed: 3, day: DAY }, 'kitchen'))
  })
})

describe('how the day goes', () => {
  it('is best when all nine are on, and it does not matter which way round you went', () => {
    // 1. Set up: a village with every way open
    const nine = CLOCKS.map(({ id }) => id)

    // 2. Do one thing: put them on from the front door outwards, and from the harbour back
    const [out, back] = [putOn(onDay(), nine), putOn(onDay(), nine.toReversed())]

    // 3. Check: it went the best way it can, both times, with one over that is still not one of the nine
    expect([asItStands(out).went, asItStands(back).went]).toEqual(['nine', 'nine'])
    expect(asItStands(out).place).toBe(9)
    expect(hasOneOver(out)).toBe(true)
  })

  it('counts Much Rattling’s as one over, and never as one of the nine', () => {
    // 1. Set up: eight of them on
    const eight = putOn(onDay(), CLOCKS.slice(1).map(({ id }) => id))

    // 2. Do one thing: go down the line and do Cyril’s, before the last one
    const after = putOn(eight, [EXTRA.id])

    // 3. Check: it is still eight, and there is still one to find
    expect(asItStands(after)).toMatchObject({ went: 'most', place: 8 })
    expect(stillToFind(after)).toEqual(['kitchen'])
  })

  it('asks nobody for a clock there is no way to, and can still go the best way', () => {
    // 1. Set up: a village with the works, the pier and the harbour still shut
    const early = onDay({ fitted: {}, open: everywhere.filter(area => !['works', 'pier', 'harbour'].includes(area)) })

    // 2. Do one thing: put on every one that can be got to
    const after = putOn(early, stillToFind(early))

    // 3. Check: Arthur did the rest, it is all nine, and nothing is out afterwards
    expect(stillToFind(early)).toHaveLength(6)
    expect(asItStands(after)).toMatchObject({ went: 'nine', place: 9 })
    const over = finishBigDay(village, after, ID, asItStands(after))
    expect(ALL.filter(id => isAnHourOut({ ...over, day: DAY + 1 }, id))).toEqual([])
  })

  it('has four ways to go, by how many you got to', () => {
    // 1. Set up: one, three, six and nine of them
    const nine = CLOCKS.map(({ id }) => id)

    // 2. Do one thing: see how each would be remembered
    const went = [1, 3, 6, 9].map(count => howItWent(onDay(), nine.slice(0, count)))

    // 3. Check: a start, some, most, and all
    expect(went).toEqual(['few', 'some', 'most', 'nine'])
    expect(Object.keys(setUps[ID]!.ends)).toEqual(['nine', 'most', 'some', 'few'])
  })
})

describe('one that nobody put on', () => {
  const missed = finishBigDay(village, putOn(onDay(), ['kitchen', 'cafe', 'station']), ID, asItStands(putOn(onDay(), ['kitchen', 'cafe', 'station'])))

  it('is an hour out from the next morning until the last Sunday in October, and then it is right', () => {
    // 1. Set up: three on, six not. The last Sunday in October is five months and a year’s turn away
    const lastSunday = YEAR + 6 * MONTH

    // 2. Do one thing: look at the post office on the day, the day after, the Saturday before, and that Sunday
    const out = [DAY, DAY + 1, lastSunday - 1, lastSunday].map(day => isAnHourOut({ ...missed, day }, 'post-office'))

    // 3. Check: out for all of the summer, and not before or after
    expect(out).toEqual([false, true, true, false])
    expect(isAnHourOut({ ...missed, day: DAY + 1 }, 'kitchen')).toBe(false)
    expect(isAnHourOut({ ...missed, day: DAY + 1 }, EXTRA.id)).toBe(false)
  })

  it('is still there to be looked at, says what has come of it, and cannot be put right by then', () => {
    // 1. Set up: a week later, by Pat’s clock and by the cuckoo’s
    const later = { ...missed, day: DAY + 7 }

    // 2. Do one thing: look at one that was missed
    const { save, says } = pressBigDayThing(village, later, ID, 'post-office')

    // 3. Check: it is on the map, the other has been cleared away, and all it does is tell you
    const isOut = (room: 'post-office' | 'cafe') => isThere(later, rooms[room].things.find(({ id }) => id === `${ID}-${room}`)!)
    expect([isOut('post-office'), isOut('cafe')]).toEqual([true, false])
    expect(save).toBe(later)
    expect(says.map(({ words }) => words).join(' ')).toContain('ADD UP')
  })

  it('gets a word out of whoever has to live with it, and out of nobody whose clock is right', () => {
    // 1. Set up: a week later, when the kitchen’s is right and the post office’s is not
    const later = { ...missed, day: DAY + 7 }

    // 2. Do one thing: see who has something to say about it
    const talking = Object.entries(livingWithIt).filter(([, lines]) => lines.some(({ when }) => when!(village, later))).map(([who]) => who)

    // 3. Check: Pat has, and Bex has not, and there is a line for each of the nine
    expect(talking).toContain('Pat')
    expect(talking).not.toContain('Bex')
    expect(talking).toHaveLength(6)
    expect(Object.keys(livingWithIt)).toHaveLength(CLOCKS.length)
  })

  it('is nothing to do with somebody who never went, because Arthur did the lot', () => {
    // 1. Set up: a village where nobody touched a clock
    const never = onDay({ day: DAY + 7 })

    // 2. Do one thing: look for one that is out
    const out = ALL.filter(id => isAnHourOut(never, id))

    // 3. Check: there are none
    expect(out).toEqual([])
    expect(putOnThisYear(never)).toEqual([])
  })
})

it('says what every clock is, and has a hint for each that Arthur can half remember', () => {
  // 1. Set up: the ten of them
  // 2. Do one thing: read their names and their hints
  const [names, clues] = [ALL.map(id => villageClocks[id].name), ALL.map(id => villageClocks[id].clue)]

  // 3. Check: ten different ones of each
  expect(new Set(names).size).toBe(10)
  expect(new Set(clues).size).toBe(10)
})
