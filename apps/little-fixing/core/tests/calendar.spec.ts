import { describe, expect, it } from 'vitest'
import { dayName, isDaytime, isFriday, isMonday, isSaturday, weekday } from '../src/rules/calendar'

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
})
