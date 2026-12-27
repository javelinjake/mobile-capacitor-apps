import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { bigDaysSoon, bigDayWords, christmasGame as game, jokes, saysOfBigDays, scenes, talkTo, toMakeForADay, village, whereIs } from '../src'
import { DAYS_IN_A_YEAR } from '../src/rules/calendar'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const { asBookmark, atTheTable, CRACKERS, crackersToday, fromBookmark, groansIn, howItWent, JOKES, NOVELTIES } = game

const DAY = 56
const allMended = fitted(...village.parts.map(({ id }) => id))
const dinner: Partial<Save> = { day: DAY, minute: 12 * 60 + 5, seen: scenes.map(({ id }) => id), quests: questsOver }
const everybody = saveWith({ ...dinner, open: everywhere, hasTicket: true, fitted: allMended })
/** Nowhere open yet but the high street. */
const early = saveWith({ ...dinner, open: ['home', 'street'], fitted: fitted('gate-handle') })
const inAYear = (save: Save, years: number): Save => ({ ...save, day: save.day + years * DAYS_IN_A_YEAR })

describe('the crackers at Christmas dinner', () => {
  it('are five, each with somebody different who is really at the table, and the same five whenever you ask', () => {
    // 1. Set up: a village with everybody in it, and one with only the high street open

    // 2. Do one thing: look at the crackers in both
    const [full, few] = [everybody, early].map(save => crackersToday(village, save))

    // 3. Check: five people, all of them in the café, with the joke that is about them
    for (const [crackers, save] of [[full!, everybody], [few!, early]] as const) {
      const pullers = crackers.map(({ who }) => who)
      expect(new Set(pullers).size).toBe(CRACKERS)
      expect(pullers.map(who => whereIs(village, save, who)?.room)).toEqual(pullers.map(() => 'cafe'))
      expect(crackers.map(({ joke }) => JOKES.find(({ id }) => id === joke)!.who)).toEqual(pullers)
      expect(crackersToday(village, save)).toEqual(crackers)
    }
  })

  it('have five new jokes in them every year for four years, and other things of no use', () => {
    // 1. Set up: a village with everybody in it, for five Christmases

    // 2. Do one thing: look at what is in the crackers, every year
    const years = [0, 1, 2, 3, 4].map(year => crackersToday(village, inAYear(everybody, year)))

    // 3. Check: all twenty jokes in four years, and then the first five come round again. All ten things in two years
    const jokesIn = years.map(crackers => crackers.map(({ joke }) => joke))
    expect(jokesIn.slice(0, 4).flat().sort()).toEqual(JOKES.map(({ id }) => id).sort())
    expect(jokesIn[4]).toEqual(jokesIn[0])
    expect(years.slice(0, 2).flat().map(({ inside }) => inside).sort()).toEqual([...NOVELTIES].sort())
  })

  it('never have a joke in them that was there last year, however few there were at the table', () => {
    // 1. Set up: thirty villages with only the high street open, and with one more person at the table each year than the year before
    const seeds = Array.from({ length: 30 }, (_, seed) => seed)
    const guests = JOKES.slice(0, 10).map(({ who }) => who)

    // 2. Do one thing: look at five Christmases in each
    const small = seeds.map(seed => [0, 1, 2, 3, 4].map(year => crackersToday(village, inAYear({ ...early, seed }, year))))
    const growing = seeds.map(seed => [0, 1, 2, 3, 4].map(year => game.crackersFor(inAYear({ ...early, seed }, year), guests.slice(0, 5 + year))))

    // 3. Check: no year has one of the year before’s
    for (const years of [...small, ...growing]) {
      years.slice(1).forEach((crackers, index) => {
        const lastYear = years[index]!.map(({ joke }) => joke)
        expect(crackers.filter(({ joke }) => lastYear.includes(joke))).toEqual([])
      })
    }
  })

  it('never have the bad answer in the same place every time', () => {
    // 1. Set up: forty villages

    // 2. Do one thing: see which of the three it is, in every cracker
    const places = Array.from({ length: 40 }, (_, seed) => crackersToday(village, { ...everybody, seed }).map(({ endings }) => endings.indexOf('groan'))).flat()

    // 3. Check: first, second and third, all about as often
    for (const place of [0, 1, 2])
      expect(places.filter(one => one === place).length).toBeGreaterThan(places.length / 5)
  })
})

describe('the twenty jokes', () => {
  it('all finish three different ways, and whoever pulled it has something different to say about each', () => {
    // 1. Set up: all twenty of them
    const all = JOKES.map(({ id }) => jokes[id])

    // 2. Do one thing: count what there is
    const counts = all.map(({ ends, says }) => [new Set(Object.values(ends)).size, new Set(Object.values(says)).size])

    // 3. Check: three and three, and no two jokes ask the same thing
    expect(counts).toEqual(all.map(() => [3, 3]))
    expect(new Set(all.map(({ asks }) => asks)).size).toBe(20)
  })
})

describe('how Christmas dinner goes', () => {
  it('is measured in groans, and answering all of them properly has an ending of its own', () => {
    // 1. Set up: none of them groaned at, up to all five
    const said = Array.from({ length: 6 }, (_, groans) => [...Array.from({ length: groans }, () => 'groan' as const), ...Array.from({ length: 5 - groans }, () => 'sense' as const)])

    // 2. Do one thing: see how each went
    const went = said.map(howItWent)

    // 3. Check: five is the most there is, most of them is good, and hardly any is that you made sense
    expect(went).toEqual(['sense', 'sense', 'sense', 'groans', 'groans', 'roof'])
    expect(said.map(groansIn)).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('can be written down half way and read back, and never minds what it is given', () => {
    // 1. Set up: three crackers in, and something that was never written by anybody
    const said = ['groan', 'odd', 'sense'] as const

    // 2. Do one thing: write it down and read it back
    const back = fromBookmark(asBookmark(said))

    // 3. Check: the same three, and nothing at all from nonsense
    expect(back).toEqual(said)
    expect(fromBookmark('sprouts groan gravy')).toEqual(['groan'])
    expect(fromBookmark()).toEqual([])
  })

  it('has a chair for everybody who lives here', () => {
    // 1. Set up: everybody there is

    // 2. Do one thing: count the chairs that are taken, in the whole village and in a small one
    const [all, few] = [atTheTable(village, everybody), atTheTable(village, early)]

    // 3. Check: twenty, and in the small one only people you know
    expect(all).toHaveLength(20)
    expect(few.length).toBeGreaterThanOrEqual(5)
    expect(few).not.toContain('Mags' satisfies Who)
  })
})

describe('two big days in one weekend', () => {
  const thursday: Partial<Save> = { day: DAY - 2, minute: 10 * 60, open: everywhere, hasTicket: true, fitted: allMended, seen: scenes.map(({ id }) => id), quests: questsOver }

  it('are both news, one at a time', () => {
    // 1. Set up: two days before the second of them, and nobody has mentioned either
    const save = saveWith(thursday)

    // 2. Do one thing: talk to Sunita twice
    const first = talkTo(village, save, 'Sunita')
    const second = talkTo(village, first.save, 'Sunita')

    // 3. Check: the first of the two, and then the other
    expect(first.says.map(({ words }) => words)).toEqual(bigDayWords['longest-night']!.news.Sunita)
    expect(second.says.map(({ words }) => words)).toEqual(bigDayWords['christmas-dinner']!.news.Sunita)
  })

  it('both have something to print, and something to look forward to', () => {
    // 1. Set up: you have heard about both
    const save = saveWith({ ...thursday, bigDays: { 'longest-night': { year: 0, heard: 1 }, 'christmas-dinner': { year: 0, heard: 1 } } })

    // 2. Do one thing: ask what there is to make, and what Kit has to say
    const [toMake, says] = [toMakeForADay(save).map(({ id }) => id), saysOfBigDays(save, 'Kit')]

    // 3. Check: both, the first of them first
    expect(bigDaysSoon(save).map(({ big }) => big.id)).toEqual(['longest-night', 'christmas-dinner'])
    expect(toMake).toEqual(['tree-star', 'dinner-hats'])
    expect(says).toEqual([bigDayWords['longest-night']!.before.Kit, bigDayWords['christmas-dinner']!.before.Kit].flat())
  })
})
