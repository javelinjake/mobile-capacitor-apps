import type { Grid } from '@ld/half-time-core'
import { findDay, openUp } from '@ld/half-time-core'
import { describe, expect, it } from 'vitest'
import { clockWords, gasWords, importsWords, tankWords, tipWords } from '@/features/play/play-words'

const cupFinal = findDay('cup-final')!
const clocksGoBack = findDay('clocks-go-back')!

function gridAt(second: number, change: Partial<Grid> = {}): Grid {
  return { ...openUp(cupFinal, 'wind').grid, second, ...change }
}

describe('the clock', () => {
  it('counts down to the next moment, names it, then lets it go', () => {
    expect(clockWords(cupFinal, 22)).toBe('7:22, half-time in 0:23')
    expect(clockWords(cupFinal, 50)).toBe('7:50, half-time')
    expect(clockWords(cupFinal, 70)).toBe('8:10, full time in 0:35')
    expect(clockWords(cupFinal, 119.9)).toBe('8:59')
  })

  it('goes back an hour on the night it should', () => {
    const { at, minutes } = clocksGoBack.clock.goesBack!
    expect(minutes).toBe(60)
    expect(clockWords(clocksGoBack, at - 0.1).startsWith('1:59')).toBe(true)
    expect(clockWords(clocksGoBack, at).startsWith('1:00')).toBe(true)
  })
})

describe('the line beside the chart', () => {
  it('says what is coming, then that it is here', () => {
    expect(tipWords(cupFinal, gridAt(20))).toBe('1.4 million kettles at 7:45')
    expect(tipWords(cupFinal, gridAt(46))).toBe('Here they come')
    expect(tipWords(cupFinal, gridAt(50))).toBe('It’s peaking now')
    expect(tipWords(cupFinal, gridAt(60))).toBe('Another 1.1 million at 8:45')
    expect(tipWords(cupFinal, gridAt(116))).toBe('Nearly there')
  })

  it('puts the dark first, then the wind farm', () => {
    const urnley = { town: 4, until: 65 }
    expect(tipWords(cupFinal, gridAt(52, { dark: [urnley], windOffUntil: 60 }))).toBe('Urnley is dark')
    expect(tipWords(cupFinal, gridAt(52, { dark: [urnley, { town: 5, until: 66 }] }))).toBe('Urnley and Steeping are dark')
    expect(tipWords(cupFinal, gridAt(52, { dark: [urnley, { town: 5, until: 66 }, { town: 1, until: 67 }] }))).toBe('3 towns are dark')
    expect(tipWords(cupFinal, gridAt(20, { windOffUntil: 25 }))).toBe('A wind farm’s switched off')
  })
})

describe('the controls', () => {
  it('says how much water is left, in seconds', () => {
    expect(tankWords(24)).toBe('20 seconds left')
    expect(tankWords(1.2)).toBe('1 second left')
    expect(tankWords(0)).toBe('0 seconds left')
  })

  it('counts imports in', () => {
    expect(importsWords(gridAt(10))).toBe('Imports')
    expect(importsWords(gridAt(10, { onTheWay: [{ lands: 14, to: 0.5 }] }))).toBe('Lands in 4 seconds')
    expect(importsWords(gridAt(13.5, { onTheWay: [{ lands: 14, to: 0.5 }] }))).toBe('Lands in 1 second')
    expect(importsWords(gridAt(14.2, { onTheWay: [{ lands: 14, to: 0.5 }] }))).toBe('Imports')
  })

  it('says where gas is going only while it is going', () => {
    expect(gasWords(8.3, 10.4)).toBe('8.3 GW, heading for 10.4')
    expect(gasWords(6.6, 6.6)).toBe('6.6 GW')
  })
})
