import type { Save, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDayLeft, bigDaySoFar, bigDayWords, broughtTo, canGo, giftName, haveBeenTo, isDressedFor, passTime, printCopy, saysOfBigDays, scenes, setUps, sleep, talkTo, toMakeForADay, village, wake, whereIs, whoIsIn, yearOf } from '../src'
import { rooms } from '../src/places/rooms'
import { press } from '../src/play/press'
import { bigDayDice } from '../src/rules/big-day'
import { FOR_A_BIG_DAY } from '../src/rules/big-day-prints'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import { DAYS_IN_A_YEAR, monthOf } from '../src/rules/calendar'
import { isStallEarly, openPitch, pitchToday } from '../src/rules/stall'
import { everywhere, fitted, plenty, printers, questsOver, saveWith } from './save-with'

/** The big days, for all of them that have been made, however many that is by now. */

const built = bigDays.filter(({ id }) => setUps[id])
const each = built.map(big => [big.name, big, setUps[big.id]!] as const)
const mended = fitted(...village.parts.map(({ id }) => id))
const seen = scenes.map(({ id }) => id)
/** The whole village open and mended, on this day at this minute, and nobody after anything else. */
const on = (day: number, minute: number, changes: Partial<Save> = {}) => saveWith({ day, minute, open: everywhere, hasTicket: true, fitted: mended, seen, quests: questsOver, spools: plenty, printers: printers(1), ...changes })
const wordsOf = (says: readonly { words: string }[]) => says.map(({ words }) => words)
const someEnd = (id: string) => Object.keys(setUps[id]!.ends)[0]!
/** Every other one heard about and been to this year, so that two of them in one weekend can be asked about one at a time. */
const onlyThis = (id: string, year = 1) => Object.fromEntries(built.filter(big => big.id !== id).map(big => [big.id, { year, heard: year, went: someEnd(big.id) }]))

describe.each(each)('%s', (_, big, setUp) => {
  const { id, opens, closes } = big
  const day = firstDayOf(big)
  const words = bigDayWords[id]!
  const tellers = Object.keys(words.news) as Who[]

  it('is mentioned once, by the first person you talk to who knows, from two days before', () => {
    // 1. Set up: three days before, then two, and somebody who would bring it up
    const [teller, other] = tellers as [Who, Who]
    const [early, inTime] = [on(day - 3, 10 * 60, { bigDays: onlyThis(id) }), on(day - 2, 10 * 60, { bigDays: onlyThis(id) })]

    // 2. Do one thing: talk to them on each, and then to somebody else who knows
    const before = talkTo(village, early, teller)
    const told = talkTo(village, inTime, teller)
    const again = talkTo(village, told.save, other)

    // 3. Check: nothing on the first day, all of it on the second, and nobody says it all twice
    expect(wordsOf(before.says)).not.toEqual(words.news[teller])
    expect(wordsOf(told.says)).toEqual(words.news[teller])
    expect(wordsOf(again.says)).not.toEqual(words.news[other])
  })

  it('has everything out from the morning, and no other day', () => {
    // 1. Set up: the morning before it, the morning of it, and the morning after
    const mornings = [day - 1, day, day + 1].map(on => saveWith({ day: on }))

    // 2. Do one thing: look for its things on the maps
    const out = mornings.map(save => Object.values(rooms).flatMap(({ things }) => things.filter(thing => thing.id.startsWith(`${id}-`) && thing.when!(save))).length)

    // 3. Check: only on the day, and all of them
    expect(out).toEqual([0, setUp.things.length, 0])
    expect(mornings.map(save => isDressedFor(save, id))).toEqual([false, true, false])
  })

  it('has everybody there while it is on, where they should be, and home again afterwards', () => {
    // 1. Set up: just after it opens, and more than an hour after it closes
    const [during, over] = [on(day, opens + 1), on(day, Math.min(closes + 61, 1499))]
    const guests = [...new Set(setUp.comes.filter(({ isAfter, once, from = 0 }) => !isAfter && !once && from <= opens).map(({ who }) => who))]

    // 2. Do one thing: see where they all are
    const found = guests.map(who => whereIs(village, during, who))
    const later = guests.filter(who => setUp.comes.some((comer) => {
      const now = whereIs(village, over, who)
      return comer.who === who && comer.room === now?.room && comer.at[0] === now.at.x && comer.at[1] === now.at.y
    }))

    // 3. Check: each is on one of their own spots, and then on none of them
    expect(found.map((now, index) => setUp.comes.some(comer => comer.who === guests[index] && comer.room === now?.room && comer.at[0] === now.at.x && comer.at[1] === now.at.y))).toEqual(guests.map(() => true))
    expect(later).toEqual([])
  })

  it.skipIf(setUp.hasNoPage)('starts with a word with whoever runs it, or with A on the thing itself', () => {
    // 1. Set up: it is on
    const save = on(day, opens + 1)
    const starts = setUp.things.find(thing => thing.starts)!
    const thing = rooms[starts.room].things.find(one => one.id === `${id}-${starts.id}`)!
    // Arthur is out on the street, and the first of his clocks is in your kitchen
    const isThereToAsk = setUp.comes.some(({ who, room }) => who === setUp.host && room === starts.room)

    // 2. Do one thing: do it each way
    const [talked, pressed] = [talkTo(village, save, setUp.host), press(village, save, { thing }, 0)]

    // 3. Check: they ask you the same way if they are there to, somebody lends you theirs, and the page is the same page
    expect(wordsOf(talked.says)).toEqual(wordsOf([...words.asks, ...words.lent]))
    expect(wordsOf(pressed.says)).toEqual(isThereToAsk ? wordsOf(talked.says) : [])
    expect(talked.then).toEqual({ kind: 'big-day', day: id })
    expect(pressed.then).toEqual({ kind: 'big-day', day: id, thing: starts.id })
  })

  it('gives you something to print in passing, puts it by, and never minds if you did not', () => {
    // 1. Set up: two days before, having been told, with a printer doing nothing
    const told = talkTo(village, on(day - 2, 10 * 60, { bigDays: onlyThis(id) }), tellers[0]!).save
    const [print] = setUp.prints

    // 2. Do one thing: print it, and let it finish
    const made = passTime(village, printCopy(village, told, 'printer-1', print!.id, FOR_A_BIG_DAY).save, print!.minutes + 1)

    // 3. Check: it was on the list before and nowhere else after, and on the day it is yours they talk about
    expect(toMakeForADay(told).map(item => item.id)).toEqual(setUp.prints.map(item => item.id))
    expect(broughtTo(made, id)).toBe(print!.id)
    expect([made.shelf, made.carrying]).toEqual([[], []])
    expect(wordsOf(talkTo(village, { ...made, day, minute: opens + 1 }, setUp.host).says)).toContain(words.brought[0]!.words)
  })

  it.each(Object.keys(setUp.ends))('can go “%s”, once a year, with something for it and an hour or so gone', (went) => {
    // 1. Set up: it is on
    const save = on(day, opens + 1)

    // 2. Do one thing: finish it, and then try to finish it again
    const done = bigDayDone(village, save, id, { went })
    const twice = bigDayDone(village, done.save, id, { went })

    // 3. Check: it is written down, the words are for how it went, the time has gone by, and the second go does nothing
    expect(done.save.bigDays[id]).toMatchObject({ year: 1, went })
    // Some have something to say before it that depends on what was done: the list of clocks turns up.
    const first = words.first?.(save).length ?? 0
    expect(wordsOf(done.says).slice(first, first + words.ends[went]!.says.length)).toEqual(wordsOf(words.ends[went]!.says))
    expect(done.save.minute).toBe(save.minute + setUp.takes.minutes)
    expect(twice).toEqual({ save: done.save, says: [] })
    // Whoever runs it has something to say about it, that night and the next day as well.
    expect(saysOfBigDays(done.save, setUp.host)[0]).toBe([words.ends[went]!.after[setUp.host]].flat()[0])
  })

  it('costs nothing to look at, and counts as having been if you wander off half way', () => {
    // 1. Set up: somebody who has only looked, and somebody who had begun
    const looked = on(day, opens + 1)
    const begun = bigDaySoFar(looked, id, { went: someEnd(id) })

    // 2. Do one thing: both of them close the page
    const [after, left] = [bigDayLeft(village, looked, id), bigDayLeft(village, begun, id)]

    // 3. Check: the first can still do it, and the second was there, for as long as they were unless it goes on all day
    expect(after).toEqual({ save: looked, says: [] })
    expect(haveBeenTo(begun, id)).toBe(false)
    expect(haveBeenTo(left.save, id)).toBe(!setUp.isAllOver)
    expect(left.says.length > 0).toBe(!setUp.isAllOver)
  })

  it('comes to whatever you had done if you go to bed in the middle of it, or the phone does', () => {
    // 1. Set up: begun, and never finished
    const evening = { ...bigDaySoFar(on(day, opens + 1), id, { went: someEnd(id) }), minute: 22 * 60 }

    // 2. Do one thing: sleep
    const { save: morning } = wake(village, evening, sleep(village, evening), 'slept')

    // 3. Check: you were there, and it is remembered how it went
    expect(haveBeenTo(morning, id, morning.day - 1)).toBe(true)
    expect(morning.bigDays[id]).toEqual({ year: 1, went: someEnd(id) })
  })

  it('comes to whatever you had done when you sleep in for days after it, as well', () => {
    // 1. Set up: half way through it, past closing, and three nights in one go
    const evening = bigDaySoFar(on(day, 22 * 60), id, { went: someEnd(id) })
    const nights = [1, 2, 3].reduce<Save>(night => sleep(village, { ...night, minute: 22 * 60 }), evening)

    // 2. Do one thing: wake up
    const { save: morning } = wake(village, evening, nights, 'slept-in')

    // 3. Check: it is over, and it is remembered how it went
    expect(morning.day).toBe(day + 3)
    expect(haveBeenTo(morning, id, day)).toBe(true)
    expect(morning.bigDays[id]).toEqual({ year: 1, went: someEnd(id) })
  })

  it('is nothing lost when you never go, and comes round again', () => {
    // 1. Set up: it is about to close, and you never went
    const before = on(day, closes - 1)

    // 2. Do one thing: let it close, sleep, and come back in a year
    const morning = sleep(village, { ...passTime(village, before, 2), minute: 22 * 60 })
    const nextYear = on(day + DAYS_IN_A_YEAR, opens + 1, { bigDays: morning.bigDays })

    // 3. Check: nothing was taken, somebody has something to say about it, and there it is again
    expect(morning.bigDays).toEqual({})
    expect(morning.cash).toBe(before.cash)
    expect(Object.keys(words.missed).some(who => saysOfBigDays(morning, who as Who).length > 0)).toBe(true)
    expect(talkTo(village, nextYear, setUp.host).then ?? setUp.hasNoPage).toBeTruthy()
  })

  it.each(Object.keys(setUp.ends))('is remembered a year later when it went “%s”', (went) => {
    // 1. Set up: two days before it, a year on
    const save = on(day + DAYS_IN_A_YEAR - 2, 10 * 60, { bigDays: { ...onlyThis(id, 2), [id]: { year: 1, went } } })
    const rememberers = Object.entries(words.ends[went]!.lastYear) as [Who, string | string[]][]
    // There can have been another only yesterday, and that comes first
    const withoutIt = (who: Who) => saysOfBigDays({ ...save, bigDays: { ...save.bigDays, [id]: { year: 0 } } }, who)

    // 2. Do one thing: ask each of the people who would remember
    const said = rememberers.map(([who]) => saysOfBigDays(save, who).find(line => !withoutIt(who).includes(line)))

    // 3. Check: it is the first thing any of them says about this one
    expect(said).toEqual(rememberers.map(([, line]) => [line].flat()[0]))
  })

  it('is nobody’s news while there is no way to get there', () => {
    // 1. Set up: the day before and the day itself, with nowhere open but the high street and home
    const [before, today] = [on(day - 1, 10 * 60, { open: [], hasTicket: false }), on(day, opens + 1, { open: [], hasTicket: false })]
    const isNear = canGo(before, big.area)

    // 2. Do one thing: ask what there is to make, and whether anybody has come
    const [toMake, there] = [toMakeForADay(before), whoIsIn(village, today, big.room).filter(({ who, at }) => setUp.comes.some(comer => comer.who === who && comer.at[0] === at.x && comer.at[1] === at.y))]

    // 3. Check: only for a place you can walk to
    expect(toMake.length > 0).toBe(isNear)
    expect(there.length > 0).toBe(isNear)
  })
})

describe('a big day on a Saturday', () => {
  it.each(each.filter(([, big]) => big.weekday === 'Saturday'))('%s leaves you a stall on the pier: before it when it is in the evening, and otherwise afterwards', (_, big, setUp) => {
    // 1. Set up: somebody with a stall, as the day opens, and when the stall does
    const save = on(firstDayOf(big), big.opens + 1)
    const pitch = pitchToday(save)!

    // 2. Do one thing: do your part, and be at the stall at whichever end of the day it is
    const after = bigDayDone(village, save, big.id, { went: Object.keys(setUp.ends)[0]! }).save
    const atTheStall = isStallEarly(save.day) ? { ...save, minute: pitch.opens } : { ...after, minute: Math.max(after.minute, pitch.opens) }

    // 3. Check: it is open then, for as long as the early one is or longer, and never while the big day wants you
    expect(openPitch(atTheStall)).toMatchObject({ area: 'pier' })
    expect(pitch.closes - atTheStall.minute).toBeGreaterThanOrEqual(4 * 60)
    expect(pitch.closes <= big.opens || pitch.opens >= big.closes).toBe(true)
  })
})

describe('the big days, all together', () => {
  it('leave everything as it was when May comes round again', () => {
    // 1. Set up: the last night of April, with the village mended, the party cleared up after and every big day so far been to, and what the book gives for that already yours
    const bigDaysBeen = Object.fromEntries(built.map(({ id }) => [id, { year: 1, went: someEnd(id) }]))
    const before = on(DAYS_IN_A_YEAR, 22 * 60, { cash: 1234, bigDays: bigDaysBeen, seen: [...seen, 'housewarming-over', 'shell-wood'] })

    // 2. Do one thing: sleep
    const morning = sleep(village, before)

    // 3. Check: it is May, and nothing is broken again, shut again, forgotten or gone
    expect([morning.day, monthOf(morning.day), yearOf(morning.day)]).toEqual([85, 'May', 2])
    const { fitted: stillMended, open, quests, seen: stillSeen, hasTicket, spools, bigDays: been } = morning
    expect({ fitted: stillMended, open, quests, seen: stillSeen, hasTicket, spools, bigDays: been })
      .toEqual({ fitted: before.fitted, open: before.open, quests: before.quests, seen: before.seen, hasTicket: true, spools: before.spools, bigDays: bigDaysBeen })
    expect(morning.cash).toBeGreaterThanOrEqual(before.cash)
  })

  it('roll the same dice all year, and other dice the next', () => {
    // 1. Set up: the week before one, the day itself, and a year later
    const days = [6, 13, 13 + DAYS_IN_A_YEAR]

    // 2. Do one thing: roll on each
    const rolls = days.map(day => bigDayDice({ seed: 5, day }, 'long-table').next())

    // 3. Check: what they talk about beforehand is what you find there
    expect(days.map(yearOf)).toEqual([1, 1, 2])
    expect(rolls[0]).toBe(rolls[1])
    expect(rolls[2]).not.toBe(rolls[0])
  })

  it('give something that has a name for every way there is to do well', () => {
    // 1. Set up: every present on every big day
    const gifts = built.flatMap(({ id }) => Object.values(setUps[id]!.ends).flat())

    // 2. Do one thing: say what each is
    const names = gifts.map(giftName)

    // 3. Check: nothing is blank, and nothing is a bug in a box
    expect(names.length).toBeGreaterThan(0)
    expect(names.filter(name => !name || name.includes('undefined'))).toEqual([])
  })
})
