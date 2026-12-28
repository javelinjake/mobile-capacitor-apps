import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { bigDayWords, daysOnThePage, isDressedFor, village, whatsOn, whereIs } from '../src'
import { saysOfBigDays, talkBigDay } from '../src/play/big-days'
import { endingOver } from '../src/play/scenes'
import { wake } from '../src/play/waking'
import { finishBigDay, hearOf } from '../src/rules/big-day'
import { bigDayFor } from '../src/rules/big-day-prints'
import { dayName, DAYS_IN_A_YEAR, monthOf } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { allHeard } from '../src/rules/house'
import { pitchToday } from '../src/rules/stall'
import { weatherOn } from '../src/rules/weather'
import { LONGEST_LINE } from '../src/story/types'
import { everywhere, fitted, saveWith } from './save-with'

const FRIDAY = 47
const NAME = 'bonfire-night'
const { news, before, morning, morningAfterTheLight } = bigDayWords[NAME]!

/** The evening of a day, with the last of the lens gone in and the light about to come round. */
function lastPiece(day: number, changes: Partial<Save> = {}) {
  return saveWith({
    day,
    minute: 20 * 60,
    hasTicket: true,
    open: everywhere,
    fitted: { ...fitted(...village.parts.map(({ id }) => id)), 'lens-gear': { day, plastic: 'Nylon', pieces: 8 } },
    seen: ['last-tram', ...allHeard(village)],
    ...changes,
  })
}
const nextDay = (evening: Save) => wake(village, evening, sleep(village, evening), 'slept')
/** The days on the calendar page that have it on them. */
const daysWithIt = (save: Save) => daysOnThePage(save).filter(day => whatsOn(village, save, day).some(thing => thing.kind === 'big-day' && thing.big.id === NAME))

describe('the light, when it comes back on Bonfire Night', () => {
  it('puts the fireworks off to the evening after, and to no other', () => {
    // 1. Set up: that Friday with the last piece in, the same having been to the fireworks first, and the day before
    const evenings = [lastPiece(FRIDAY), lastPiece(FRIDAY, { bigDays: { [NAME]: { year: 1, went: 'most' } } }), lastPiece(FRIDAY - 1)]

    // 2. Do one thing: watch the light come round
    const after = evenings.map(endingOver)

    // 3. Check: Saturday only for whoever would have missed it, and always Friday the year after
    expect([dayName(FRIDAY), monthOf(FRIDAY)]).toEqual(['Friday', 'November'])
    expect(after.map(daysWithIt)).toEqual([[FRIDAY + 1], [FRIDAY], [FRIDAY]])
    expect(after.map(save => [0, 1].map(more => bigDayFor(save, FRIDAY + DAYS_IN_A_YEAR + more)?.big.id ?? null))).toEqual(after.map(() => [NAME, null]))
  })

  it('has everything on the Saturday that there would have been on the Friday', () => {
    // 1. Set up: the evening of the light
    const evening = endingOver(lastPiece(FRIDAY))

    // 2. Do one thing: go to bed, and get up
    const { save, says } = nextDay(evening)
    const atSix = { ...save, minute: 18 * 60 + 5 }

    // 3. Check: you are told, it is dry, the quay is laid out, people come, the stall is early, and going is having been
    expect(says.map(({ words }) => words)).toContain(morningAfterTheLight)
    expect(says.map(({ words }) => words)).not.toContain(morning)
    expect(weatherOn(save)).toBe('dry')
    expect([isDressedFor(evening, NAME), isDressedFor(save, NAME)]).toEqual([false, true])
    expect(whereIs(village, atSix, 'Noor')?.room).toBe('harbour')
    expect(pitchToday(save)?.closes).toBeLessThanOrEqual(16 * 60)
    const been = finishBigDay(village, atSix, NAME, { went: 'most' })
    const [entry] = whatsOn(village, been, FRIDAY + 1).filter(({ kind }) => kind === 'big-day')
    expect(entry).toMatchObject({ youWent: true })
  })

  it('has nobody still saying Friday', () => {
    // 1. Set up: the same evening, and the morning after
    const evening = endingOver(lastPiece(FRIDAY))
    const { save } = nextDay(evening)
    const who = Object.keys(before) as (keyof typeof before)[]

    // 2. Do one thing: hear what everybody has to say about it, on both, and be told about it for the first time
    const heard = [evening, save].map(when => who.flatMap(one => saysOfBigDays(hearOf(when, NAME), one)))
    const told = (Object.keys(news) as (keyof typeof news)[]).flatMap(one => talkBigDay(village, save, one)?.says.map(({ words }) => words) ?? [])

    // 3. Check: it is tomorrow and then tonight, in a sentence that still fits its box
    expect(heard.map(words => words.length)).toEqual([heard[0]!.length, heard[0]!.length])
    expect(heard[0]!.length).toBeGreaterThan(who.length - 1)
    for (const words of [...heard.flat(), ...told]) {
      expect(words).not.toMatch(/Friday|[.!?] to(?:night|morrow)/)
      expect(words.length, words).toBeLessThanOrEqual(LONGEST_LINE)
    }
    expect(heard[0]).toContain('Fireworks tomorrow! We used to have those on the boat! They were called FLARES! It was less relaxing!')
    expect(heard[1]).toContain('Fireworks tonight! We used to have those on the boat! They were called FLARES! It was less relaxing!')
  })
})
