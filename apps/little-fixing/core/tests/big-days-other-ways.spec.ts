import type { Save, Who } from '../src'
import { beforeEach, describe, expect, it } from 'vitest'
import { bigDayLeft, bigDaySoFar, bigDayWords, haveBeenTo, saysOfBigDays, scenes, setUps, sleep, talkTo, toMakeForADay, village, wake, wantsYou, whereIs } from '../src'
import { bigDayDone, bigDayLater, pressBigDayThing, toTheBigDay } from '../src/play/big-days'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import { everywhere, fitted, plenty, printers, questsOver, saveWith } from './save-with'

/** What the frame does for the kinds of day that are not one page and an end: some have three stalls, and one has nothing to play at all. */

/** Every scene has been, or its people would be waiting for you where it happens, and not at supper. */
const seen = scenes.map(({ id }) => id)
const on = (day: number, minute: number, changes: Partial<Save> = {}) => saveWith({ day, minute, open: everywhere, hasTicket: true, fitted: fitted(...village.parts.map(({ id }) => id)), seen, quests: questsOver, spools: plenty, printers: printers(1), ...changes })
const wordsOf = (says: readonly { words: string }[]) => says.map(({ words }) => words)

/** A day on the calendar, with the Long Table's people and words. In here only. */
const MADE_UP = 'marrow-show'
const big = bigDays.find(({ id }) => id === MADE_UP)!
const table = setUps['long-table']!
const words = bigDayWords['long-table']!
const day = firstDayOf(big)
const open = on(day, big.opens + 1)

describe('a day with something in more than one place', () => {
  beforeEach(() => {
    setUps[MADE_UP] = { ...table, isAllOver: true }
    bigDayWords[MADE_UP] = words
  })

  it('goes on when you shut the page after one of them, and nobody asks you all over again', () => {
    // 1. Set up: one stall done, and the page shut
    const left = bigDayLeft(village, bigDaySoFar(open, MADE_UP, { went: 'spilt' }), MADE_UP)

    // 2. Do one thing: go up to the next
    const next = pressBigDayThing(village, left.save, MADE_UP, 'table')

    // 3. Check: nothing was said and nothing is over, and its page opens with not a word
    expect(left.says).toEqual([])
    expect(haveBeenTo(left.save, MADE_UP)).toBe(false)
    expect(next).toEqual({ save: left.save, says: [], then: { kind: 'big-day', day: MADE_UP, thing: 'table' } })
  })

  it('is over when the page says that was the last of them, whichever way the page is shut', () => {
    // 1. Set up: the last one done
    const last = bigDaySoFar(open, MADE_UP, { went: 'gravy' }, { isOver: true })

    // 2. Do one thing: press B
    const left = bigDayLeft(village, last, MADE_UP)

    // 3. Check: how it went, and it is written down
    expect(wordsOf(left.says)).toEqual(expect.arrayContaining(wordsOf(words.ends.gravy!.says)))
    expect(left.save.bigDays[MADE_UP]).toEqual({ year: 1, went: 'gravy' })
  })
})

describe('a day with nothing to play', () => {
  beforeEach(() => {
    setUps[MADE_UP] = { ...table, hasNoPage: true }
    bigDayWords[MADE_UP] = words
  })

  it('is done with a word with whoever runs it, the best way there is, and only once', () => {
    // 1. Set up: it is on
    // 2. Do one thing: talk to them, and then talk to them again
    const first = talkTo(village, open, table.host)
    const again = talkTo(village, first.save, table.host)

    // 3. Check: all of it said, no page, written down, and after that it is only talk
    expect(wordsOf(first.says).slice(0, words.asks.length)).toEqual(wordsOf(words.asks))
    expect(wordsOf(first.says)).toEqual(expect.arrayContaining(wordsOf(words.ends.gravy!.says)))
    expect(first.then).toBeUndefined()
    expect(first.save.bigDays[MADE_UP]).toEqual({ year: 1, went: 'gravy' })
    expect(again.save).toBe(first.save)
    expect(again.says).toHaveLength(1)
  })
})

describe('when it is on', () => {
  const [id, first] = ['long-table', firstDayOf(bigDays.find(day => day.id === 'long-table')!)]
  const { opens, closes } = bigDays.find(day => day.id === id)!

  it('can only be begun while it is open, by the clock and by the line at the bottom', () => {
    // 1. Set up: a minute before it opens, as it opens, the last minute of it, and as it closes
    const saves = [opens - 1, opens, closes - 1, closes].map(minute => on(first, minute))

    // 2. Do one thing: press the table in each, and read the line
    const pages = saves.map(save => pressBigDayThing(village, save, id, 'table').then !== undefined)
    const lines = saves.map(save => toTheBigDay(save)?.words ?? bigDayLater(save)?.words ?? null)

    // 3. Check: "later", then that it is on, and then nothing
    expect(pages).toEqual([false, true, true, false])
    expect(lines).toEqual(['The Long Table is at 6:00pm', words.next, words.next, null])
  })

  /** Standing just there, on the quay. */
  const isAt = (save: Save, who: Who, [x, y]: readonly number[]) => {
    const place = whereIs(village, save, who)
    return place?.room === 'harbour' && place.at.x === x && place.at.y === y
  }

  it('has whoever runs it there an hour before, everybody while it is on, and nobody gone home for an hour after', () => {
    // 1. Set up: an hour and a minute before, an hour before, as it opens, an hour after it closes, and a minute after that
    const minutes = [opens - 61, opens - 60, opens, closes + 59, closes + 60]

    // 2. Do one thing: count who has come for it
    const come = minutes.map(minute => table.comes.filter(({ who, at }) => isAt(on(first, minute), who, at)).map(({ who }) => who))

    // 3. Check: nobody, Mags by herself, everybody twice, and nobody
    expect(come.map(({ length }) => length)).toEqual([0, 1, 10, 10, 0])
    expect(come[1]).toEqual(['Mags'])
  })

  it('leaves whoever runs it where they are, even with something of theirs broken, and nobody comes from a place there is no way to', () => {
    // 1. Set up: Mending Morning, with Sunita’s tap broken up at the works, which she likes to stand beside. And the Long Table, with everywhere open, and with only the high street and the harbour
    const { 'canteen-urn-tap': _, ...allButTheTap } = on(first, opens).fitted
    const morning = bigDays.find(({ id }) => id === 'mending-morning')!
    const tapIsBroken = { asked: ['canteen-urn-tap'], fitted: allButTheTap, place: 'works-3' as const }
    const [hers, usual] = [firstDayOf(morning), firstDayOf(morning) + 1].map(day => on(day, morning.opens + 1, tapIsBroken))
    const [allOpen, halfShut] = [everywhere, ['home', 'street', 'harbour'] as const].map(open => on(first, opens + 1, { open: [...open] }))

    // 2. Do one thing: look for each of them
    const [sunita, nextDay] = [hers!, usual!].map(save => whereIs(village, save, 'Sunita')!)
    const [came, stayed] = [allOpen!, halfShut!].map(save => table.comes.filter(({ who, room }) => whereIs(village, save, who)?.room === room).map(({ who }) => who))

    // 3. Check: Sunita has tea to pour, and is back by her tap the next day. Everybody can come to supper, but not from past anywhere that is still shut: the gardens, the pier, which is where Kit is by then, or the works, where Bex is
    expect([sunita!.at.x, sunita!.at.y]).toEqual(setUps['mending-morning']!.comes.find(({ who }) => who === 'Sunita')!.at)
    expect(nextDay!.room).toBe('works')
    expect(came).toEqual(table.comes.map(({ who }) => who))
    expect(came!.filter(who => !stayed!.includes(who))).toEqual(['Kit', 'Joyce', 'Fitz', 'Bex'])
  })

  it('has a bubble over whoever runs it until you have done your part, and says so as you wake up', () => {
    // 1. Set up: the night before, and the day itself before and after
    const evening = on(first - 1, 22 * 60)
    const [before, after] = [on(first, opens + 1), bigDayDone(village, on(first, opens + 1), id, { went: 'mats' }).save]

    // 2. Do one thing: sleep, and see who is after a word
    const { says } = wake(village, evening, sleep(village, evening), 'slept')
    const isWanted = [before, after].map(save => wantsYou(village, save).includes('Mags'))

    // 3. Check: it is the first thing you hear about after the night you had, and Mags stops waving once it is done
    expect(wordsOf(says)).toContain(words.morning)
    expect(isWanted).toEqual([true, false])
  })

  it('has somebody say they missed you as soon as it is over, and not while there is still time', () => {
    // 1. Set up: a minute before it closes and a minute after, for somebody who never went
    const [still, gone] = [on(first, closes - 1), on(first, closes + 1)]

    // 2. Do one thing: ask Mags
    const [during, missed] = [still, gone].map(save => saysOfBigDays(save, 'Mags'))

    // 3. Check: there is still gravy, and then there is always next year
    expect(during).toEqual([words.during.Mags].flat())
    expect(missed).toEqual([words.missed.Mags].flat())
  })

  it('has somebody sit down to eat only once you have done your part', () => {
    // 1. Set up: Len, who has somewhere else to be for it afterwards
    const chair = { who: 'Len', room: 'harbour', at: [20, 20], facing: 'up', isAfter: true } as const
    setUps[id] = { ...table, comes: [...table.comes, { ...chair, at: [20, 20] }] }
    const save = on(first, opens + 1)

    // 2. Do one thing: see where he is before, and after
    const at = [save, bigDayDone(village, save, id, { went: 'gravy' }).save].map(now => whereIs(village, now, 'Len')?.at.x)
    setUps[id] = table

    // 3. Check: at the table to begin with, and then in his chair
    expect(at).toEqual([table.comes.find(({ who }) => who === 'Len')!.at[0], 20])
  })

  it('has what to print for it on the printer from the day before, whether or not anybody told you', () => {
    // 1. Set up: two days before, the day before, and the morning of it, with nobody having said a word
    const mornings = [first - 2, first - 1, first].map(day => on(day, 10 * 60))

    // 2. Do one thing: ask what there is to print
    const toMake = mornings.map(save => toMakeForADay(save).map(({ id }) => id))

    // 3. Check: not until the day before
    expect(toMake).toEqual([[], ['table-rings'], ['table-rings']])
  })

  it('does not offer you a second lot of what is on a printer already, or put by', () => {
    // 1. Set up: the day before, with it on the printer, and with it done
    const nothing = on(first - 1, 10 * 60)
    const [printer] = nothing.printers
    const going = { ...nothing, printers: [{ ...printer!, job: { part: 'table-rings', plastic: 'PLA' as const, for: 'big-day', left: 10, takes: 30 } }] }
    const done = on(first - 1, 10 * 60, { bigDays: { [id]: { year: 0, made: { year: 1, item: 'table-rings' } } } })

    // 2. Do one thing: ask what there is to print, in both, and in the second a year later
    const toMake = [going, done, { ...done, day: first - 1 + 84 }].map(save => toMakeForADay(save).map(({ id }) => id))

    // 3. Check: nothing either time, and this year’s rings are no good next year
    expect(toMake).toEqual([[], [], ['table-rings']])
  })

  it('says who won the bet before anything else, and nothing about a bet that nobody made', () => {
    // 1. Set up: it is on, and three ways for it to go
    const save = on(first, opens + 1)
    const ways = [{ went: 'spilt', answer: 'kit' }, { went: 'spilt', answer: 'nobody' }, { went: 'gravy' }]

    // 2. Do one thing: finish it each way
    const firstWords = ways.map(how => bigDayDone(village, save, id, how).says[0]!.words)

    // 3. Check: Kit first, both times there was a bet to settle
    expect(firstWords).toEqual([words.answers!.kit![0]!.words, words.answers!.nobody![0]!.words, words.ends.gravy!.says[0]!.words])
  })
})
