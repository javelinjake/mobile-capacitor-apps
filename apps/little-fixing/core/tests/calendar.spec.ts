import { describe, expect, it } from 'vitest'
import { bigDayOn, bigDays } from '../src/rules/big-days'
import { dayAndMonth, dayInWords, dayName, DAYS_IN_A_YEAR, firstOfTheMonth, isDaytime, isFriday, isMonday, isSaturday, monthOf, MONTHS, weekday, yearOf } from '../src/rules/calendar'

const upTo = (days: number) => Array.from({ length: days }, (_, index) => index + 1)

describe('the calendar', () => {
  it('starts on a Monday and comes round every seven days', () => {
    // 1. Set up: the first nine days
    const days = upTo(9)

    // 2. Do one thing: name them
    const names = days.map(weekday)

    // 3. Check: Monday to Sunday, then Monday again, with the long name for a sentence
    expect(names).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'])
    expect(dayName(9)).toBe('Tuesday')
  })

  it('has one market day, one stall day and one Monday a week', () => {
    // 1. Set up: a month
    const days = upTo(28)

    // 2. Do one thing: pick out each kind of day
    const [mondays, fridays, saturdays] = [isMonday, isFriday, isSaturday].map(test => days.filter(test))

    // 3. Check: four of each, a week apart
    expect([mondays, fridays, saturdays]).toEqual([[1, 8, 15, 22], [5, 12, 19, 26], [6, 13, 20, 27]])
  })

  it('hands over from the day to the night at ten, and back at seven', () => {
    // 1. Set up: a minute either side of each
    const minutes = [7 * 60 - 1, 7 * 60, 22 * 60 - 1, 22 * 60]

    // 2. Do one thing: ask whether it is daytime
    const answers = minutes.map(isDaytime)

    // 3. Check: from seven, until ten
    expect(answers).toEqual([false, true, true, false])
  })

  it('has twelve months of a week each, from May to April', () => {
    // 1. Set up: the last day of one and the first of the next, at each place it could go wrong
    const days = [1, 7, 8, 56, 57, 84, 85]

    // 2. Do one thing: say which month and which year each is in
    const found = days.map(day => [monthOf(day), yearOf(day), firstOfTheMonth(day)])

    // 3. Check: the year turns over in May, when the game began, and not in January
    expect(found).toEqual([['May', 1, 1], ['May', 1, 1], ['June', 1, 8], ['December', 1, 50], ['January', 1, 57], ['April', 1, 78], ['May', 2, 85]])
  })

  it('says the day and the month, in a few letters, and never a number', () => {
    // 1. Set up: every day of a year
    const days = upTo(DAYS_IN_A_YEAR)

    // 2. Do one thing: write each the way the clock does
    const words = days.map(dayAndMonth)

    // 3. Check: no two the same, no number in any, none longer than the clock has room for, and the ones we know
    expect(new Set(words).size).toBe(DAYS_IN_A_YEAR)
    expect(words.filter(word => /\d/.test(word))).toEqual([])
    expect(Math.max(...words.map(word => word.length))).toBe('Mon, March'.length)
    expect([words[0], words[8], words[33], words[55]]).toEqual(['Mon, May', 'Tue, June', 'Sat, Sept', 'Sun, Dec'])
  })

  it('says which year a day was in, but only once that is not this one', () => {
    // 1. Set up: the second Tuesday of the game
    const tuesday = 9

    // 2. Do one thing: look back on it that week, a year on and three years on
    const words = [10, 9 + DAYS_IN_A_YEAR, 9 + 3 * DAYS_IN_A_YEAR].map(today => dayInWords(tuesday, today))

    // 3. Check: nothing, then last year, then how many
    expect(words).toEqual(['a Tuesday in June', 'a Tuesday in June, last year', 'a Tuesday in June, 3 years ago'])
  })

  it('does not call a day last year until the same month has come round again', () => {
    // 1. Set up: the last Sunday in April, and a Saturday in the first May
    const [april, may] = [84, 6]

    // 2. Do one thing: look back on both the next morning, on Monday in the second May, and on April from the April after
    const words = [dayInWords(april, 85), dayInWords(may, 85), dayInWords(april, 84 + DAYS_IN_A_YEAR - 6)]

    // 3. Check: yesterday was only yesterday, and a whole year of months has gone by for the other two
    expect(words).toEqual(['a Sunday in April', 'a Saturday in May, last year', 'a Sunday in April, last year'])
  })

  it('has a big day in every month, at the same time every year', () => {
    // 1. Set up: every day of two years
    const days = upTo(DAYS_IN_A_YEAR * 2)

    // 2. Do one thing: find the big ones
    const found = days.flatMap(day => bigDayOn(day) ? [{ day, id: bigDayOn(day)!.id, month: monthOf(day) }] : [])

    // 3. Check: none missing, no month without one, and the second year the same as the first
    expect(found.slice(0, bigDays.length).map(({ id }) => id)).toEqual(bigDays.map(({ id }) => id))
    expect(new Set(found.map(({ month }) => month))).toEqual(new Set(MONTHS))
    expect(found.slice(bigDays.length).map(({ day }) => day - DAYS_IN_A_YEAR)).toEqual(found.slice(0, bigDays.length).map(({ day }) => day))
  })
})
