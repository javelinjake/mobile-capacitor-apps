import { describe, expect, it } from 'vitest'
import { countdownWords } from '@/features/game/lib/time-words'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

describe('a countdown in words', () => {
  it('is minutes and seconds in the last hour, hours and minutes before that, and days from two days out', () => {
    expect(countdownWords(9 * MINUTE + 5 * SECOND)).toBe('9:05')
    expect(countdownWords(3 * HOUR + 4 * MINUTE)).toBe('3h 04m')
    expect(countdownWords(47 * HOUR + 59 * MINUTE)).toBe('47h 59m')
    expect(countdownWords(62 * HOUR + 13 * MINUTE)).toBe('2d 14h')
  })

  it('never goes below zero, and rounds a part second up', () => {
    expect(countdownWords(-5)).toBe('0:00')
    expect(countdownWords(1)).toBe('0:01')
  })
})
