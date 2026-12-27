import type { RowId } from '../src/rules/book'
import { describe, expect, it } from 'vitest'
import { book, bookRows, dayName, DAYS_IN_A_YEAR, howFull, isEverybodyAtTheGate, sleep, village } from '../src'
import { FILLS_THE_BOOK, playThrough, roughWalks } from '../src/simulate'

/** Whole games by somebody who does everything there is, for as long as it takes. */

const FOUR_YEARS = DAYS_IN_A_YEAR * 4

describe('somebody who fills in the book', () => {
  it.each(FILLS_THE_BOOK)('gets to all of it, and not a day before the last thing: $name', { timeout: 60_000 }, (kind) => {
    // 1. Set up: a player who never lets anything go by
    const walk = roughWalks(village)

    // 2. Do one thing: play until there is nothing left, and play the same game again but for the last day of it
    const { save, finished, filled } = playThrough(village, walk, kind, 1, FOUR_YEARS)
    const theDayBefore = playThrough(village, walk, kind, 1, save.day - 1).save
    const nextMorning = sleep(village, { ...save, minute: 22 * 60 })

    // 3. Check: full, and the postcards are last, because there is one a week. Pat had never counted it all until the morning after, and then they are all at the gate
    expect([finished, howFull(village, save)]).toEqual([true, 'full'])
    expect(bookRows.map(({ id }) => id).filter((id: RowId) => filled[id] === undefined)).toEqual(['postcards'])
    expect(save.day).toBeGreaterThan(2 * DAYS_IN_A_YEAR)
    expect(save.day).toBeLessThan(3 * DAYS_IN_A_YEAR)
    expect(['Monday', 'Tuesday']).toContain(dayName(save.day))
    expect(book(village, theDayBefore).done).toBeLessThan(book(village, theDayBefore).of)
    expect([save, theDayBefore].map(one => one.book.counted)).toEqual([0, 0])
    expect(isEverybodyAtTheGate(nextMorning)).toBe(true)
  })
})
