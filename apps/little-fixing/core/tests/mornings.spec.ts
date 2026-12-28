import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { talkTo } from '../src/play/talk'
import { wake } from '../src/play/waking'
import { DAY_STARTS, dayName, monthOf } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { PATS_VAN } from '../src/rules/deliveries'
import { allHeard } from '../src/rules/house'
import { village } from '../src/rules/village'
import { isBankHoliday, weatherOn } from '../src/rules/weather'
import * as told from '../src/story/told'
import { everywhere, fitted, saveWith } from './save-with'

/** Goes to bed at nine on the night before this day, and wakes up on it. */
function wakeOn(day: number, changes: Partial<Save> = {}) {
  const evening = saveWith({ day: day - 1, minute: 21 * 60, seen: ['first-morning', 'first-order', 'first-lent', 'first-step', ...allHeard(village)], fitted: fitted('gate-handle'), ...changes })
  return wake(village, evening, sleep(village, evening), 'slept').says
}
/** The first day of this weather in some village, after the days that are always dry. */
const dayOf = (weather: string, seed: number) => Array.from({ length: 82 }, (_, index) => index + 3).find(day => weatherOn({ seed, day }) === weather)!

describe('the morning after the light, when it came back on the evening of a big day that does not wait for it', () => {
  it('says why there was no walk, and says nothing about it to anybody who went or on any other day', () => {
    // 1. Set up: the last Saturday in October the last piece went in, then the same with the Lantern Walk been to first, and then the Friday before
    const saturday = 41
    const night = (day: number, bigDays: Save['bigDays'] = {}) => {
      const evening = saveWith({ day, minute: 22 * 60, hasTicket: true, open: everywhere, fitted: { ...fitted(...village.parts.map(({ id }) => id)), 'lens-gear': { day, plastic: 'Nylon', pieces: 8 } }, bigDays, seen: ['the-light', 'last-tram', ...allHeard(village)] })
      return wake(village, evening, sleep(village, evening), 'slept').says.map(({ words }) => words)
    }

    // 2. Do one thing: wake up after each
    const mornings = [night(saturday), night(saturday, { 'lantern-walk': { year: 1, went: 'bright' } }), night(saturday - 1)]

    // 3. Check: only when you missed it for the light
    expect([dayName(saturday), monthOf(saturday)]).toEqual(['Saturday', 'October'])
    expect(mornings.map(says => says.includes(told.lightInstead('The Lantern Walk')[0]!.words))).toEqual([true, false, false])
  })
})

describe('something in the wrong plastic, as you wake up', () => {
  it('is said by name on the morning it has gone, with the reason only the first time', () => {
    // 1. Set up: Len’s radio knob and the cup hooks, both in a plastic that will not last, and the nights before each of them goes
    const inThe = (day: number, ...ids: string[]) => ({ asked: ids, cracks: [], day })
    const night = (seen: string[], ...gone: string[]) => {
      const evening = saveWith({ day: 3, minute: 21 * 60, seen: ['first-morning', 'first-order', ...allHeard(village), ...seen], fitted: { ...fitted('gate-handle'), ...Object.fromEntries(gone.map(id => [id, { day: 1, plastic: 'TPU' as const, pieces: 1 }])) } })
      return wake(village, evening, { ...sleep(village, evening), ...inThe(4, ...gone) }, 'slept').says.map(({ words }) => words)
    }

    // 2. Do one thing: wake up to one for the first time, then to another, then to both at once
    const mornings = [night([], 'radio-knob'), night(['first-crack'], 'cup-hooks'), night(['first-crack'], 'radio-knob', 'cup-hooks')]

    // 3. Check: each is told by name, and why only the first time
    expect(mornings.map(says => says[1])).toEqual([
      'The radio knob has given way. The wrong plastic does. Nobody minds. Print it again.',
      'The cup hooks have given way in the night.',
      'The radio knob and one other thing have given way in the night.',
    ])
  })
})

describe('what is said over and over', () => {
  it('is not the same thing on the same day of the week, when somebody is given another of something', () => {
    // 1. Set up: three Tuesdays running
    const tuesdays = [58, 65, 72]

    // 2. Do one thing: hand another one over, on each of them
    const said = tuesdays.map(told.anotherGiven)

    // 3. Check: three different things
    expect(new Set(said).size).toBe(3)
  })

  it('is not the same for a fortnight, when somebody has another one off you every day', () => {
    // 1. Set up: fourteen days, and nothing to do in them but another handle
    const fortnight = Array.from({ length: 14 }, (_, index) => 60 + index)

    // 2. Do one thing: hand one over on each of them, and be asked on each of the first eleven
    const given = fortnight.map(told.anotherGiven)
    const asked = fortnight.slice(0, 11).map(day => told.anotherPlease('the handle', day))

    // 3. Check: no two of them the same
    expect(new Set(given).size).toBe(14)
    expect(new Set(asked).size).toBe(11)
  })

  it('is something new for every piece of the light, all the way up the stairs', () => {
    // 1. Set up: seven still to come, down to the last one
    const left = [7, 6, 5, 4, 3, 2, 1]

    // 2. Do one thing: put each piece in
    const said = left.flatMap(told.pieceIn).map(({ words }) => words)

    // 3. Check: it counts down properly, and never puts it the same way twice
    expect(said.every((words, at) => words.includes(left[at] === 1 ? 'One more to go' : `${left[at]} more to go`))).toBe(true)
    expect(new Set(said.map(words => words.split('to go')[1])).size).toBe(7)
  })
})

describe('the weather, as you wake up', () => {
  it('is one line when there is some, and nothing at all when it is dry', () => {
    // 1. Set up: the first windy, wet, foggy, snowy and dry mornings in one village
    const mornings = ['wind', 'rain', 'fog', 'snow', 'dry'].map(weather => ({ weather, day: dayOf(weather, 9) }))

    // 2. Do one thing: wake up on each
    const says = mornings.map(({ day }) => wakeOn(day, { seed: 9 }))

    // 3. Check: how you slept, and then the weather, in words of its own
    const lines = Object.values(told.weatherLines).map(all => all.map(({ words }) => words))
    expect(says.map(boxes => boxes.length)).toEqual([2, 2, 2, 2, 1])
    expect(says.every(boxes => boxes[0] === told.morning[0])).toBe(true)
    expect(says.slice(0, 4).map((boxes, index) => lines[index]!.includes(boxes[1]!.words))).toEqual([true, true, true, true])
  })

  it('has a name for every day, with the month and the weather in it, dry ones too', () => {
    // 1. Set up: the first dry, windy, wet, foggy and snowy days in one village
    const days = ['dry', 'wind', 'rain', 'fog', 'snow'].map(weather => dayOf(weather, 9))

    // 2. Do one thing: say what each is like outside
    const words = days.map(day => told.dayOutside({ seed: 9, day }))

    // 3. Check: the weather, the day of the week and the month, for each
    const skies = ['dry', 'windy', 'wet', 'foggy', 'snowy']
    expect(words).toEqual(days.map((day, index) => `a ${skies[index]} ${dayName(day)} in ${monthOf(day)}`))
  })

  it('is never in the way: it goes unsaid when there are three boxes already', () => {
    // 1. Set up: a wet morning, after a night with two repairs to speak of and one print finished
    const day = dayOf('rain', 9)
    const yesterday = { day: day - 1, plastic: 'PETG' as const, pieces: 1 }
    const printing = { id: 'printer-1', kind: 'small' as const, job: { part: 'radio-knob', plastic: 'PETG' as const, left: 30, takes: 60 } }
    const busy: Partial<Save> = { seed: 9, open: everywhere, fitted: { ...fitted('gate-handle'), 'reel-handle': yesterday, 'lantern-clips': yesterday }, asked: ['radio-knob'], measured: ['radio-knob'], printers: [printing] }

    // 2. Do one thing: wake up, and wake up again in the same rain with nothing to speak of
    const [full, empty] = [wakeOn(day, busy), wakeOn(day, { seed: 9 })]

    // 3. Check: three boxes and not a word about it, and then a word
    const isWeather = ({ words }: { words: string }) => told.weatherLines.rain.some(line => line.words === words)
    expect([full.length, full.some(isWeather)]).toEqual([3, false])
    expect(empty.some(isWeather)).toBe(true)
  })

  it('does not say the same thing two wet mornings running', () => {
    // 1. Set up: every pair of wet mornings in a year of one village, with no bank holiday in them
    const isWet = (day: number) => weatherOn({ seed: 9, day }) === 'rain' && !isBankHoliday(day)
    const pairs = Array.from({ length: 80 }, (_, index) => index + 3).filter(day => isWet(day) && isWet(day + 1))

    // 2. Do one thing: wake up on both mornings of each
    const said = pairs.map(day => [day, day + 1].map(each => wakeOn(each, { seed: 9 }).at(-1)!.words))

    // 3. Check: there are some, and the second is never the first again
    expect(pairs.length).toBeGreaterThan(0)
    expect(said.filter(([first, second]) => first === second)).toEqual([])
  })

  it('leaves a morning that starts with a scene to the scene', () => {
    // 1. Set up: the light came back last night, a Tuesday, in a village where Wednesday is wet, and where it is dry
    const [wet, dry] = ['rain', 'dry'].map(weather => Array.from({ length: 200 }, (_, seed) => seed).find(seed => weatherOn({ seed, day: 45 }) === weather))
    const lit = { ...fitted(...village.parts.map(({ id }) => id)), 'lens-gear': { day: 44, plastic: 'Nylon' as const, pieces: 8 } }
    const seen = ['first-morning', 'first-order', 'the-light', 'last-tram']

    // 2. Do one thing: wake up on the morning after in both
    const says = [wet!, dry!].map(seed => wakeOn(45, { seed, fitted: lit, seen }))

    // 3. Check: Bex speaks first, and nobody mentions the rain
    expect([wet, dry]).not.toContain(undefined)
    expect(says[0]).toEqual(says[1])
  })

  it('rains on the bank holiday, in every village, and two people say so', () => {
    // 1. Set up: August’s Monday, in twenty villages where Pat’s van is old news
    const seeds = Array.from({ length: 20 }, (_, seed) => seed)
    const day = 22

    // 2. Do one thing: wake up on it, and stop to talk to Pat all the way through the morning
    const mornings = seeds.map(seed => wakeOn(day, { seed }))
    const said = Array.from({ length: 30 }, (_, step) => talkTo(village, saveWith({ day, minute: DAY_STARTS + step * 7, open: ['home', 'street'], fitted: fitted(...village.parts.map(({ id }) => id)), seen: ['first-morning', PATS_VAN] }), 'Pat').says[0]!.words)

    // 3. Check: the same line for everybody, and Pat has something to say about it too
    expect(monthOf(day)).toBe('August')
    expect(mornings.map(boxes => boxes.at(-1))).toEqual(seeds.map(() => told.bankHoliday[0]))
    expect(said.some(words => words.includes('bank holiday'))).toBe(true)
  })
})
