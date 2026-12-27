import type { Save, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { bigDayDone, bigDayWords, scenes, setUps, talkTo, village } from '../src'
import { bigDays, firstDayOf } from '../src/rules/big-days'
import { DAYS_IN_A_YEAR } from '../src/rules/calendar'
import { everywhere, fitted, plenty, printers, questsOver, saveWith } from './save-with'

/** How a big day went is said for certain the next day, and again before the next one: once each, by the first person you talk to who would say so. */

const built = bigDays.filter(({ id }) => setUps[id])
const each = built.map(big => [big.name, big] as const)
const mended = fitted(...village.parts.map(({ id }) => id))
const seen = scenes.map(({ id }) => id)
const on = (day: number, minute: number, changes: Partial<Save> = {}) => saveWith({ day, minute, open: everywhere, hasTicket: true, fitted: mended, seen, quests: questsOver, spools: plenty, printers: printers(1), ...changes })
const bestEnd = (id: string) => Object.keys(setUps[id]!.ends)[0]!
/** Every other one is over and spoken for, so that two of them in one weekend can be asked about one at a time. */
const onlyThis = (id: string, day: number, year = 1) => Object.fromEntries(built.filter(big => big.id !== id).map(big => [big.id, { year, heard: year, recalled: day, went: bestEnd(big.id) }]))
const everyMinute = Array.from({ length: 14 }, (_, turn) => 10 * 60 + turn * 7)

describe.each(each)('%s', (_, big) => {
  const { id, opens } = big
  const day = firstDayOf(big)
  const { nextDay, lastYear } = bigDayWords[id]!.ends[bestEnd(id)]!

  it('is the first thing somebody says about it the next day, whatever the time, and only the once', () => {
    // 1. Set up: your part done, and the next day at fourteen different times
    const [who, line] = Object.entries(nextDay)[0] as [Who, string | string[]]
    const { save } = bigDayDone(village, on(day, opens + 1, { bigDays: onlyThis(id, day + 1) }), id, { went: bestEnd(id) })
    const mornings = everyMinute.map(minute => ({ ...save, day: day + 1, minute }))

    // 2. Do one thing: talk to them, and then talk to them again
    const first = mornings.map(morning => talkTo(village, morning, who))
    const again = first.map(({ save: after }) => talkTo(village, after, who).says[0]!.words)

    // 3. Check: it is how it went, every time, and after that they have other things to say as well
    expect(new Set(first.map(({ says }) => says[0]!.words))).toEqual(new Set([[line].flat()[0]]))
    expect(again.some(words => words !== [line].flat()[0])).toBe(true)
  })

  it('is remembered for certain two days before the next one, once somebody has told you that it is coming', () => {
    // 1. Set up: a year on, two days before it, with the news of it heard
    const [who, line] = Object.entries(lastYear)[0] as [Who, string | string[]]
    const soon = day + DAYS_IN_A_YEAR - 2
    const days = everyMinute.map(minute => on(soon, minute, { bigDays: { ...onlyThis(id, soon, 2), [id]: { year: 1, went: bestEnd(id), heard: 2, recalled: day + 1 } } }))

    // 2. Do one thing: talk to somebody who was there
    const said = days.map(save => talkTo(village, save, who))

    // 3. Check: they bring it up, and it is written down that they have
    expect(new Set(said.map(({ says }) => says[0]!.words))).toEqual(new Set([[line].flat()[0]]))
    expect(said.every(({ save }) => save.bigDays[id]!.recalled === soon)).toBe(true)
  })
})
