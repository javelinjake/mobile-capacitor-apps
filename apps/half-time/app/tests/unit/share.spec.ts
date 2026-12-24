import { dailyFinished, dailyFor, findDay, gustsFrom, isOver, moveOn, newSave, openUp, reportOn } from '@ld/half-time-core'
import { describe, expect, it } from 'vitest'
import { boastFromSave, boastOf, sorryWords } from '@/lib/share/boast'

const DATE = '2026-12-24'

function sitThrough(day: NonNullable<ReturnType<typeof findDay>>, seed: string) {
  let evening = openUp(day, seed)
  while (!isOver(day, evening))
    evening = moveOn(day, evening, gustsFrom(seed))
  return evening
}

describe('the share picture', () => {
  it('says sorry to whoever sat in the dark', () => {
    expect(sorryWords([])).toBe('Nobody noticed.')
    expect(sorryWords([4])).toBe('Sorry, Urnley.')
    expect(sorryWords([4, 5])).toBe('Sorry, Urnley and Steeping.')
    expect(sorryWords([4, 5, 0])).toBe('Sorry, all three of you.')
    expect(sorryWords([4, 5, 0, 1, 2, 3])).toBe('Sorry, all six of you.')
  })

  it('says the same from the save as it did straight after', () => {
    const day = dailyFor(DATE)
    const evening = sitThrough(day, DATE)
    const report = reportOn(day, evening)
    const saved = dailyFinished(newSave(), DATE, report, evening)
    const boast = boastOf(day, evening, report)
    expect(boast.about).toBe('24 December')
    expect(boast.line.startsWith('Two surges and a gale. ')).toBe(true)
    expect(boastFromSave(JSON.parse(JSON.stringify(saved)), DATE)).toEqual(boast)
    expect(boastFromSave(saved, '2026-12-25')).toBeUndefined()
  })

  it('names one of the twelve', () => {
    const day = findDay('cup-final')!
    const evening = sitThrough(day, 'wind')
    expect(boastOf(day, evening, reportOn(day, evening)).about).toBe('Cup final')
  })
})
