import type { Save, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDayLeft, bigDaySoFar, bigDayWords, decodeSave, giftName, halfDone, saysOfBigDays, scenes, setUps, sleep, talkTo, village, wake, whatsOn } from '../src'
import { bigDayInShort, pressBigDayThing } from '../src/play/big-days'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import numbers from '../src/rules/big-days/numbers.json'
import { DAYS_IN_A_YEAR } from '../src/rules/calendar'
import { LONGEST_LINE } from '../src/story/types'
import { everywhere, fitted, plenty, printers, questsOver, saveWith } from './save-with'

/** The app is shut in the middle of a big day, or B is pressed at the wrong moment, or the day closes on you. Nothing done is lost, and nothing is said that is not so. */

const built = bigDays.filter(({ id }) => setUps[id])
const mended = fitted(...village.parts.map(({ id }) => id))
const seen = scenes.map(({ id }) => id)
const on = (day: number, minute: number, changes: Partial<Save> = {}) => saveWith({ day, minute, open: everywhere, hasTicket: true, fitted: mended, seen, quests: questsOver, spools: plenty, printers: printers(1), ...changes })
/** The app shut, and opened again. */
function shutAndOpened(save: Save): Save {
  const read = decodeSave(village, JSON.parse(JSON.stringify(save)))
  if (!read.ok)
    throw new Error(read.detail)
  return read.value
}
const presents = ({ spools, finishes, stamps, designs }: Save) => ({ spools, finishes, stamps, designs })
const wordsOf = (says: readonly { words: string }[]) => says.map(({ words }) => words)

describe.each(built.map(big => [big.name, big, setUps[big.id]!] as const))('%s, cut short', (_, big, setUp) => {
  const { id, opens, closes } = big
  const day = firstDayOf(big)
  const words = bigDayWords[id]!
  const [best] = Object.keys(setUp.ends) as [string]
  const save = on(day, opens + 1)

  it('ends as it went, and not as if you had wandered off, when B shuts the page after the last move', () => {
    // 1. Set up: one with nothing left to do but hear how it went, and the same one ended by its own button
    const over = bigDaySoFar(save, id, { went: best }, { isOver: true })
    const byTheButton = bigDayDone(village, over, id, { went: best })

    // 2. Do one thing: press B
    const byB = bigDayLeft(village, over, id)

    // 3. Check: the same words, the same present and the same time gone
    expect(byB).toEqual(byTheButton)
    expect(wordsOf(byB.says)).toEqual(expect.arrayContaining(wordsOf(words.ends[best]!.says)))
    expect(byB.save.bigDays[id]).toEqual({ year: 1, went: best })
  })

  it.skipIf(setUp.hasNoPage)('tells you how it went when you come back to one that was over, and does not have you do it again', () => {
    // 1. Set up: over, and the app shut before the last button. Then the save read back in
    const back = shutAndOpened(bigDaySoFar(save, id, { went: best }, { isOver: true }))

    // 2. Do one thing: go up to whoever runs it
    const { save: after, says, then } = talkTo(village, back, setUp.host)

    // 3. Check: no page, only how it went, and it is written down as done
    expect(then).toBeUndefined()
    expect(wordsOf(says)).toEqual(expect.arrayContaining(wordsOf(words.ends[best]!.says)))
    expect(after.bigDays[id]).toEqual({ year: 1, went: best })
  })

  it('cannot be made any better or worse once it is over', () => {
    // 1. Set up: over, the best way there is
    const over = bigDaySoFar(save, id, { went: best }, { isOver: true })

    // 2. Do one thing: have another go at it
    const again = bigDaySoFar(over, id, { went: Object.keys(setUp.ends).at(-1)! })

    // 3. Check: nothing at all happens
    expect(again).toBe(over)
  })

  it('has a bookmark in it when the app is shut half way, and takes it out when it is over', () => {
    // 1. Set up: half way, with a note of where, and the save written and read back in
    const half = shutAndOpened(bigDaySoFar(save, id, { went: best }, { bookmark: 'as far as here' }))

    // 2. Do one thing: finish it, and look for the bookmark before, after and a year later
    const done = bigDayDone(village, half, id, { went: best }).save
    const found = [save, half, done, { ...half, day: day + DAYS_IN_A_YEAR }].map(at => halfDone(at, id)?.bookmark)

    // 3. Check: only there while there is something to carry on with
    expect(found).toEqual([undefined, 'as far as here', undefined, undefined])
    expect(done.bigDays[id]).toEqual({ year: 1, went: best })
  })

  it('has you down as having been there when it closes on you half way, for the rest of the day', () => {
    // 1. Set up: half way through it, and then a minute after the last one there is to finish it in
    const half = bigDaySoFar(save, id, { went: best })
    const closed = { ...half, minute: closes + numbers.finishBy + 1 }

    // 2. Do one thing: ask whoever runs it, look at what was put out, and read the calendar
    const said = saysOfBigDays(closed, setUp.host)
    const things = setUp.things.map(thing => wordsOf(pressBigDayThing(village, closed, id, thing.id).says)[0])
    const [entry] = whatsOn(village, closed, day)

    // 3. Check: they talk about how it went, and nobody says they missed you
    expect(said[0]).toBe([words.ends[best]!.after[setUp.host]].flat()[0])
    expect(things).toEqual(setUp.things.map(thing => words.things[thing.id]!.after))
    expect(entry).toMatchObject({ kind: 'big-day', isOver: true, youWent: true })
    expect(bigDayInShort(closed, id)).toBe(words.ends[best]!.inShort)
  })

  it.skipIf(setUp.isAllOver || setUp.hasNoPage)('takes half as long, and gives you just as much, when you wander off half way', () => {
    // 1. Set up: half way through it, going as well as it can
    const half = bigDaySoFar(save, id, { went: best })

    // 2. Do one thing: wander off
    const { save: after, says } = bigDayLeft(village, half, id)

    // 3. Check: a kind word, half the time, and all of what there is for it
    expect(wordsOf(says)).toEqual(expect.arrayContaining(wordsOf(words.left)))
    expect(after.minute).toBe(save.minute + Math.round(setUp.takes.minutes / 2))
    expect(presents(after)).toEqual(presents(bigDayDone(village, save, id, { went: best }).save))
  })

  it('is not brought up again when it was two years ago', () => {
    // 1. Set up: the day before it in the third year, for somebody who was only at the first
    const third = on(day - 1 + 2 * DAYS_IN_A_YEAR, 10 * 60, { bigDays: { [id]: { year: 1, went: best } } })

    // 2. Do one thing: ask everybody who would have said so a year later
    const says = Object.keys(words.ends[best]!.lastYear).flatMap(who => saysOfBigDays(third, who as Who))

    // 3. Check: they are only looking forward to this one
    expect(says).not.toEqual(expect.arrayContaining([Object.values(words.ends[best]!.lastYear).flat()[0]]))
    expect(says.length).toBeGreaterThan(0)
  })

  it('is still down for today on the calendar while there is some of it left to do', () => {
    // 1. Set up: half way through it, with hours to go
    const half = bigDaySoFar(save, id, { went: best })

    // 2. Do one thing: read the calendar
    const [entry] = whatsOn(village, half, day)

    // 3. Check: it says when it is on, and not that you have been
    expect(entry).toMatchObject({ kind: 'big-day', isOver: false, youWent: false })
  })

  it.each(Object.entries(setUp.ends))('says what became of one you never finished, the next morning, when it was going “%s”', (went, gifts) => {
    // 1. Set up: half way through it, late, and a first order to wake up to as well
    const evening = { ...bigDaySoFar(save, id, { went }), minute: 22 * 60 }

    // 2. Do one thing: sleep
    const { save: morning, says } = wake(village, evening, sleep(village, evening), 'slept')

    // 3. Check: what they kept for you, or that nobody minded, in one box that it fits in
    const kept = gifts.length > 0 ? `${setUp.host} kept you ${giftName(gifts[0]!)}` : `${big.name} finished without you, and nobody minded.`
    expect(wordsOf(says).filter(line => line.startsWith(kept))).toHaveLength(1)
    expect(Math.max(...wordsOf(says).map(line => line.length))).toBeLessThanOrEqual(LONGEST_LINE)
    // And you really have it, as you would have if you had stayed.
    expect(presents(morning)).toEqual(presents(bigDayDone(village, save, id, { went }).save))
    expect(morning.bigDays[id]).toEqual({ year: 1, went })
  })
})

describe('a big day this version of the game does not know', () => {
  it('is let go of, and so is something printed for it, and nothing falls over in the morning', () => {
    // 1. Set up: half way through a day that was dropped, and something printed for another that was never kept
    const [{ id }] = built as [typeof built[number]]
    const save = on(10, 22 * 60, { bigDays: { 'pancake-day': { year: 1, went: 'flat', isGoing: true }, [id]: { year: 1, went: 'all', made: { year: 1, item: 'a-frying-pan' } } } })

    // 2. Do one thing: read it back in, and sleep
    const read = shutAndOpened(save)
    const { save: morning } = wake(village, read, sleep(village, read), 'slept')

    // 3. Check: the one there is stays as it was, without what nobody can carry
    expect(read.bigDays).toEqual({ [id]: { year: 1, went: 'all' } })
    expect(morning.day).toBe(11)
  })
})
