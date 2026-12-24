import type { Day } from '../src/days/types'
import type { Diary } from '../src/grid/diary'
import type { Evening } from '../src/grid/evening'
import type { Cause, CauseId } from '../src/report/cause'
import { describe, expect, it } from 'vitest'
import { DAYS, findDay } from '../src/days'
import { cupFinal } from '../src/days/cup-final'
import { ask, isOver, moveOn, openUp } from '../src/grid/evening'
import { gustsFrom } from '../src/grid/wind'
import { STYLES } from '../src/players'
import { playDay } from '../src/players/play-day'
import { causeOf, CAUSES, secondsEarly } from '../src/report/cause'
import { reportOn, sentenceFor, sentencesFor } from '../src/report/report'
import { CUP_FINAL_SENTENCES, SENTENCES } from '../src/report/sentences'

const score = (blackouts: number) => ({ blackouts, steady: 50, cost: 1, carbon: 5000 })

/** A diary for two minutes at 50 Hz with the gas level, changed only by what the test is about. */
function diaryWith(change: { at?: number, hertz?: number, gas?: (second: number) => number, reservoir?: number, touched?: boolean } = {}): Diary {
  const seconds = Array.from({ length: 121 }, (_, second) => second)
  return {
    hertz: seconds.map(second => second === change.at ? change.hertz ?? 50 : 50),
    made: seconds.map(() => 18),
    gas: seconds.map(change.gas ?? (() => 7)),
    reservoir: seconds.map(() => change.reservoir ?? 24),
    townsLost: [],
    touched: change.touched ?? true,
  }
}

/** Gas that starts to climb at a second, at the speed real gas does, until it has climbed 1 GW. */
const climbingFrom = (start: number) => (second: number) => 7 + Math.min(1, Math.max(0, second - start) * 0.1)

/** Half-time starts at 45 seconds and peaks at 50. */
const HALF_TIME = 49
const halfTime = cupFinal.surges[0]!

function causeId(diary: Diary, blackouts: number, day: Day = cupFinal): CauseId {
  return causeOf(day, diary, score(blackouts)).id
}

describe('what a day is put down to', () => {
  // The spec's four, first.
  it('is gas early enough, when the gas was already climbing and nobody went dark', () => {
    const diary = diaryWith({ at: HALF_TIME, hertz: 49.6, gas: climbingFrom(41) })
    expect(causeOf(cupFinal, diary, score(0))).toMatchObject({ id: 'gas-early', surge: halfTime, secondsEarly: 4 })
  })

  it('is gas too late, when it had not started and a town went dark', () => {
    expect(causeId(diaryWith({ at: HALF_TIME, hertz: 48.5, gas: climbingFrom(47) }), 1)).toBe('gas-late')
  })

  it('is the reservoir, when there was nothing left in it', () => {
    expect(causeId(diaryWith({ at: HALF_TIME, hertz: 48.5, reservoir: 0 }), 1)).toBe('reservoir-empty')
  })

  it('is too much power, when a wind farm was driven off', () => {
    expect(causeId(diaryWith({ at: 30, hertz: 50.8 }), 0)).toBe('too-much')
  })

  // The rest are there so the report never blames the player for something that did not happen.
  it('is not too much power when no wind farm stopped', () => {
    expect(causeId(diaryWith({ at: 30, hertz: 50.4 }), 0)).toBe('a-bit-much')
  })

  it('is the station, when one had just tripped', () => {
    const day = findDay('tripped')!
    expect(causeId(diaryWith({ at: 50, hertz: 49 }), 0, day)).toBe('station-tripped')
  })

  it('is the wind, when it had just dropped', () => {
    const day = findDay('storm')!
    expect(causeId(diaryWith({ at: 55, hertz: 49 }), 0, day)).toBe('wind-dropped')
  })

  it('is nobody’s doing, when nothing was touched', () => {
    expect(causeId(diaryWith({ at: HALF_TIME, hertz: 48, touched: false }), 6)).toBe('hands-off')
  })

  it('is nothing at all, when the needle never left the green', () => {
    expect(causeId(diaryWith({ at: 20, hertz: 49.85 }), 0)).toBe('dead-calm')
  })
})

describe('how early the gas was', () => {
  it('counts from when it was started, even if it got there before the surge did', () => {
    expect(secondsEarly(diaryWith({ gas: climbingFrom(41) }), halfTime)).toBe(4)
    expect(secondsEarly(diaryWith({ gas: climbingFrom(30) }), halfTime)).toBe(15)
  })

  it('gives no credit for a climb that starts with the surge', () => {
    expect(secondsEarly(diaryWith({ gas: climbingFrom(45) }), halfTime)).toBe(0)
  })

  it('does not count a nudge as a start', () => {
    const nudge = (second: number) => second >= 44 ? 7.1 : 7
    expect(secondsEarly(diaryWith({ gas: nudge }), halfTime)).toBe(0)
  })
})

describe('the sentences', () => {
  it('has at least the forty the spec asks for, and none twice', () => {
    const all = [...Object.values(SENTENCES).flat(), ...Object.values(CUP_FINAL_SENTENCES).flat()]
    expect(all.length).toBeGreaterThanOrEqual(40)
    expect(new Set(all).size).toBe(all.length)
  })

  // Whatever happens, there is something true to say about it.
  it('always has one that needs neither a surge nor a dark town', () => {
    for (const id of CAUSES) {
      const plain = SENTENCES[id].filter(sentence => !/\{(?:moment|early|town)\}/.test(sentence))
      const needsSurge = ['gas-early', 'gas-late', 'not-enough', 'close-call'].includes(id)
      if (!needsSurge)
        expect(plain, id).not.toHaveLength(0)
    }
  })

  // Every way of playing every day, twenty times: the sentence always reads as a finished one.
  it('are always filled in', () => {
    for (const day of DAYS) {
      for (const style of STYLES) {
        for (let seed = 0; seed < 20; seed++) {
          const { sentence, title } = reportOn(day, playDay(day, style, seed).end)
          expect(sentence, `${day.id} ${style.id} ${seed}`).toMatch(/^[A-Z\d].*\.$/)
          expect(sentence).not.toMatch(/[{}]|\bit it\b/)
          expect(title).not.toBe('')
        }
      }
    }
  })

  it('reads like the one on the canvas', () => {
    const evening: Evening = { ...openUp(cupFinal, 'a'), diary: diaryWith() }
    const cause: Cause = { id: 'gas-early', second: 49, surge: halfTime, secondsEarly: 4 }
    expect(sentencesFor(cupFinal, evening, cause)).toContain('The gas you started {early} early saved the {part}.')
    const seeds = Array.from({ length: 60 }, (_, seed) => ({ ...evening, seed: String(seed) }))
    expect(seeds.map(one => sentenceFor(cupFinal, one, cause))).toContain('The gas you started four seconds early saved the evening.')
  })

  it('says the same thing each time the same report is opened', () => {
    const { end } = playDay(cupFinal, STYLES[1]!, 7)
    expect(reportOn(cupFinal, end)).toEqual(reportOn(cupFinal, end))
  })
})

describe('the verdict', () => {
  it('says the country is in the dark when nobody touches Cup final', () => {
    const report = reportOn(cupFinal, playDay(cupFinal, STYLES[0]!, 1).end)
    expect(report).toMatchObject({ title: 'The country’s sat in the dark', cause: { id: 'hands-off' }, lights: { nobodyDark: false } })
    expect(report.townsLit).toBe(6 - playDay(cupFinal, STYLES[0]!, 1).end.diary.townsLost.length)
  })

  it('says nobody noticed when all three lights are won', () => {
    const report = reportOn(cupFinal, playDay(cupFinal, STYLES[2]!, 1).end)
    expect(report).toMatchObject({ title: 'Nobody noticed', won: 3, townsLit: 6 })
  })
})

describe('one go at a day', () => {
  // A daily put down in a phone call is saved and picked back up. It has to be the same evening afterwards.
  it('carries on exactly where it was put down', () => {
    const gusts = gustsFrom('2027-01-01')
    const play = (from: Evening, steps: number) => {
      let evening = from
      for (let count = 0; count < steps; count++)
        evening = moveOn(cupFinal, evening, gusts)
      return evening
    }
    const straightThrough = play(ask(openUp(cupFinal, '2027-01-01'), { gas: 9 }), 900)
    const putDown = JSON.parse(JSON.stringify(play(ask(openUp(cupFinal, '2027-01-01'), { gas: 9 }), 400))) as Evening
    expect(play(putDown, 500)).toEqual(straightThrough)
  })

  it('stops when the day is over', () => {
    const { end } = playDay(cupFinal, STYLES[0]!, 3)
    expect(isOver(cupFinal, end)).toBe(true)
    expect(moveOn(cupFinal, end, gustsFrom('3'))).toBe(end)
    expect(end.diary.hertz).toHaveLength(cupFinal.seconds + 1)
  })

  it('changes nothing when the same thing is asked for again', () => {
    const evening = openUp(cupFinal, '1')
    expect(ask(evening, { gas: evening.wants.gas })).toBe(evening)
  })
})
