import type { Diary, Kind, Measured, Played } from '../src/simulate'
import { describe, expect, it } from 'vitest'
import { heardTonight } from '../src/rules/at-the-front'
import { copyKey } from '../src/rules/finishes'
import { BEST_ANSWER, stallDay } from '../src/rules/haggling'
import { countFitted } from '../src/rules/items'
import { oddCards } from '../src/rules/odd-cards'
import { newSave } from '../src/rules/save'
import { closeStall } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { BUYS_AND_FILLS, checkedTable, checkTargets, daysWithEnoughOpen, daysWithSomethingNew, daysWithSomethingToDo, DOES_EVERY_QUEST, GIVES_THINGS_AWAY, GOES_DOWN_THE_LINE, HALF_THE_BOXES, keepDiary, KINDS, LAZY, measure, mostSpentOn, ONLY_REPAIRS, openJobs, readingInMay, stalest } from '../src/simulate'
import { errands } from '../src/simulate/errands'
import { gameOf } from './games'
import { everywhere, fitted, saveWith } from './save-with'

/** What the finished game is held to, how it is measured, and the kinds of player the plan’s table names. */

const everything = KINDS[0]!
/** Three villages of each. */
const gamesOf = (kind: Kind): Played[] => [1, 2, 3].map(seed => gameOf(kind, seed))
const measured = (kind: Kind): Measured => measure(village, kind, gamesOf(kind), readingInMay(village))

const diaryOf = (days: [number, number][], ordered: number[] = []): Diary => ({ days: Object.fromEntries(days.map(([fresh, open], index) => [index + 1, { fresh, open }])), ordered: new Set(ordered), moreOfTheSame: 0 })

describe('the diary of a game', () => {
  it('counts the days with something new, the longest run without, and the days with enough on', () => {
    // 1. Set up: five days, two of them running with nothing new, and a sixth that was slept through
    const diary = diaryOf([[2, 4], [0, 3], [0, 2], [1, 10], [3, 9]])

    // 2. Do one thing: ask all three about the six days
    const counts = [daysWithSomethingNew(diary, 6), stalest(diary, 6), daysWithEnoughOpen(diary, 6, [3, 9])]

    // 3. Check: three of the six, two running, and three days with three to nine open
    expect(counts).toEqual([0.5, 2, 0.5])
  })

  it('says there was something to do on a day with an order in the book, though it is nothing new', () => {
    // 1. Set up: a day with a job, one with only an order, and one with neither
    const diary = diaryOf([[1, 1], [0, 0], [0, 0]], [2])

    // 2. Do one thing: count the days with something to do, and the ones with something new
    const counts = [daysWithSomethingToDo(diary, 3), daysWithSomethingNew(diary, 3) * 3]

    // 3. Check: two and one
    expect(counts).toEqual([2, 1])
  })

  it('counts a job as new once, on the day anybody could first get to it', () => {
    // 1. Set up: the first morning, looked at twice, and the same jobs the morning after
    const { diary, look } = keepDiary(village)
    const save = newSave(1)

    // 2. Do one thing: look three times
    look(save)
    look(save)
    look({ ...save, day: 3 })

    // 3. Check: all of them on the first day, and still open and not new on the third
    expect(diary.days[1]!.fresh).toBe(openJobs(village, save).length)
    expect(diary.days[3]!.open).toBeGreaterThanOrEqual(diary.days[1]!.open)
    expect(diary.days[3]!.fresh).toBe(diary.days[3]!.open - diary.days[1]!.open)
  })

  it('notices two of a kind running when there is nothing but more of the same', () => {
    // 1. Set up: two jobs about the fit done, with two more of those to do, and the same with a job of another kind there too
    const late = saveWith({ day: 11, open: everywhere, hasTicket: true, seen: ['meeting-ida'] })
    const without = (...ids: string[]) => ({ ...late, quests: {}, fitted: fitted(...[...village.parts, ...village.extras].map(({ id }) => id).filter(id => !ids.includes(id))), asked: ids })
    const count = (save: typeof late) => {
      const { diary, finished } = keepDiary(village)
      finished(save, 'hatch-catch')
      finished(save, 'hose-joint')
      return [openJobs(village, save).map(({ id }) => id).filter(id => save.asked.includes(id)).length, diary.moreOfTheSame]
    }

    // 2. Do one thing: finish both in each village
    const [same, other] = [count(without('crane-switch', 'reel-handle')), count(without('crane-switch', 'letterbox-flap'))]

    // 3. Check: it is noticed in the first, and not when there was something else to pick
    expect([same, other]).toEqual([[2, 1], [2, 0]])
  })
})

describe('where the time goes', () => {
  it('is whatever took the most of it, besides getting about', () => {
    // 1. Set up: a game that was mostly walking, and then plates
    const spent = { walking: 50, plates: 30, talking: 20 }

    // 2. Do one thing: ask what most of it went on
    const most = mostSpentOn(spent)

    // 3. Check: plates, as a share of everything, walking with it
    expect(most).toEqual({ on: 'plates', share: 0.3 })
  })

  it('adds up to the whole of a real game', () => {
    // 1. Set up: a game by somebody who does everything
    const [game] = gamesOf(everything)

    // 2. Do one thing: add up all it went on
    const total = Object.values(game!.spent).reduce((sum, seconds) => sum + seconds, 0)

    // 3. Check: every second, and the walking is the walking
    expect(total).toBeCloseTo(game!.seconds)
    expect(game!.spent.walking).toBeCloseTo(game!.walking)
  })
})

describe('the kinds of player the plan names', () => {
  it('include one who does nothing but repairs, and gets the light on with what they pay', () => {
    // 1. Set up: somebody who never prints an order, sells on the stall or goes to a big day
    // 2. Do one thing: play three villages
    const games = gamesOf(ONLY_REPAIRS)

    // 3. Check: all three get there, with everything mended, never an order posted, and never short of a pound
    expect(games.map(({ finished, save }) => [finished, countFitted(village, save) >= village.parts.length])).toEqual(games.map(() => [true, true]))
    expect(games.every(({ spent }) => !spent.plates && !spent['the stall'] && !spent['big days'])).toBe(true)
    expect(games.every(({ save }) => save.cash >= 0)).toBe(true)
  })

  it('include one who does half the boxes and buys one of everything', () => {
    // 1. Set up: somebody who does all of the boxes, and somebody who does half
    // 2. Do one thing: play three villages of each, and see what the boxes brought
    const [all, half] = [everything, HALF_THE_BOXES].map(kind => gamesOf(kind).reduce((sum, { spent }) => sum + (spent.plates ?? 0), 0)) as [number, number]

    // 3. Check: about half of the time at the plates, and bay three by the last day the plan gives them
    expect(half / all).toBeGreaterThan(0.3)
    expect(half / all).toBeLessThan(0.65)
    expect(gamesOf(HALF_THE_BOXES).every(({ save }) => save.place === 'works-3')).toBe(true)
  })
})

describe('the targets for the finished game', () => {
  it('are all held by the players they are about', { timeout: 60_000 }, () => {
    // 1. Set up: somebody who does everything, somebody who only does what the story needs, whose time goes on boxes, and one player for each target that is about somebody in particular
    const kinds = [everything, KINDS[1]!, GOES_DOWN_THE_LINE, LAZY, ONLY_REPAIRS, HALF_THE_BOXES, BUYS_AND_FILLS, DOES_EVERY_QUEST[0]!]

    // 2. Do one thing: measure three villages of each and go down the table
    const [first, ...rest] = kinds.map(measured)
    const checked = checkTargets([first!, ...rest])

    // 3. Check: all fifteen of them, and not one missed
    expect(checked).toHaveLength(15)
    expect(checked.filter(({ isHeld }) => !isHeld)).toEqual([])
  })

  it('are each missed by a game that is worse in just that way', () => {
    // 1. Set up: somebody who holds all of them, whoever they are about, and that game spoiled in one way for each target
    const good: Measured = { kind: everything, games: 3, finished: 3, may: 70, busyInMay: 7, light: [45, 46, 47], somethingNew: 0.95, enoughOpen: 0.85, dullDaysRunning: 1, moreOfTheSame: 0, idleMinutes: 5, walking: 0.3, mostlyOn: 'plates', onOneThing: 0.2, boughtAll: 40, lastPrinter: 0.4 }
    const spoiled: [Kind, Partial<Measured>][] = [
      [everything, { may: 76 }],
      [everything, { busyInMay: 6 }],
      [everything, { light: [45, 46, 53] }],
      [everything, { finished: 2 }],
      [everything, { somethingNew: 0.89 }],
      [everything, { dullDaysRunning: 2 }],
      [GOES_DOWN_THE_LINE, { enoughOpen: 0.79 }],
      [everything, { moreOfTheSame: 1 }],
      [everything, { walking: 0.34 }],
      [everything, { onOneThing: 0.26 }],
      [everything, { idleMinutes: 10.5 }],
      [HALF_THE_BOXES, { boughtAll: Number.POSITIVE_INFINITY }],
      [BUYS_AND_FILLS, { lastPrinter: 0.2 }],
      [LAZY, { light: [52, 52.5, 52] }],
      [DOES_EVERY_QUEST[0]!, { light: [49, 49.5, 50] }],
    ]

    // 2. Do one thing: check each beside the good one
    const missed = spoiled.map(([kind, change]) => checkTargets([good, { ...good, kind, ...change }]).filter(({ isHeld }) => !isHeld))

    // 3. Check: one target each, a different one every time, and none by the good one
    expect(missed.map(({ length }) => length)).toEqual(spoiled.map(() => 1))
    expect(new Set(missed.flat().map(({ what }) => what)).size).toBe(spoiled.length)
    expect(checkTargets([good]).filter(({ isHeld }) => !isHeld)).toEqual([])
  })

  it('are printed with whoever does worst, and a missed one stands out', () => {
    // 1. Set up: one target held and one missed
    const rows = [{ what: 'Every game finishes', target: 'All of them', who: 'Does everything', now: '3 of 3', isHeld: true }, { what: 'Time walking', target: 'Under a third', who: 'Fill it for me', now: '40%', isHeld: false }]

    // 2. Do one thing: print them
    const [, held, missed] = checkedTable(rows).split('\n')

    // 3. Check: a quiet yes, and a NO beside the name
    expect(held).toMatch(/3 of 3 +yes +Does everything$/)
    expect(missed).toMatch(/40% +NO +Fill it for me$/)
  })
})

describe('what they earn besides', () => {
  it('is an odd card off the notice board most weeks from June, for somebody who sees to the board', () => {
    // 1. Set up: somebody who never leaves a card up, and somebody who never looks
    // 2. Do one thing: play a village of each
    const [sees, passes] = [GIVES_THINGS_AWAY, everything].map(kind => gameOf(kind, 1).save.odd)

    // 3. Check: four or more by the light, every one of them the answer they were after, and none
    expect(Object.keys(sees!).length).toBeGreaterThanOrEqual(4)
    expect(Object.entries(sees!).every(([id, { answer }]) => oddCards.find(card => card.id === id)!.answers.find(one => one.id === answer)!.isRight)).toBe(true)
    expect(passes).toEqual({})
  })

  it('is a third more at the stall for one thing, when it suits who is out that evening', () => {
    // 1. Set up: a Saturday in August with something heard, a box with a bit of everything in it, and nothing else to do
    const box = { 'dragon-eggs': 2, 'cable-clips': 3, 'plant-pots': 2, 'egg-cups': 2, [copyKey({ item: 'dragon-eggs', finish: 'silk' })]: 1 }
    const save = saveWith({ day: 27, minute: 18 * 60, open: everywhere, hasTicket: true, fitted: fitted('gate-handle', 'stall-pegs'), stock: box })
    const stallOf = (kind: Kind) => errands(village, save, kind, []).find(({ at }) => at === 'stall')!.act(save).cash

    // 2. Do one thing: mind it as somebody who listens, and with the first thing out of the box
    const listening = stallOf(everything)

    // 3. Check: somebody has heard something, and it paid better than an evening with nothing at the front
    expect(heardTonight(village, save)).not.toBeNull()
    expect(listening).toBeGreaterThan(closeStall(village, save, stallDay(village, save), stallDay(village, save).talkers.map(({ kind }) => BEST_ANSWER[kind])).cash)
  })
})
