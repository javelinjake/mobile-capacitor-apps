import type { Scoop } from '../src'
import { describe, expect, it } from 'vitest'
import SOLUTIONS from '../solutions/dailies.json' with { type: 'json' }
import { addMate, canPlayDaily, checkResult, DAILIES, dailyDiggingOn, dailyFor, dailyLastDiggingOn, dailyRecordOf, dailyTideFinished, FIRST_DAILY, flipBeach, keepDailyDigging, makeScoop, newSave, pastDailies, playTide, resultToSend, runTide, tableFor, tidyName, WIDE, writeScoops } from '../src'

const solutions = SOLUTIONS as unknown as Record<string, { left: number, scoops: Scoop[] }>
const flipScoop = (scoop: Scoop): Scoop => ({ ...scoop, x1: WIDE - scoop.x1, x2: WIDE - scoop.x2 })
/** A solution as a finger would dig it, in whole units. */
const byHand = ({ dig, x1, y1, x2, y2 }: Scoop) => makeScoop({ x: x1, y: y1 }, { x: x2, y: y2 }, dig)
const TODAY = '2027-01-05'

describe('the hundred daily beaches', () => {
  it('are all there, each with its own name', () => {
    expect(DAILIES).toHaveLength(100)
    expect(new Set(DAILIES.map(({ name }) => name)).size).toBe(100)
  })

  it.each(DAILIES.map(beach => [beach.id, beach] as const))('%s is lost by doing nothing and saved by its solution, by hand or in a mirror', (id, beach) => {
    const { scoops } = solutions[id]!

    expect(scoops).toHaveLength(beach.best)
    expect(runTide(beach, []).left).toBe(0)
    expect(runTide(beach, scoops).left).toBeGreaterThanOrEqual(50)
    expect(runTide(beach, scoops.map(byHand)).left).toBeGreaterThanOrEqual(50)
    expect(runTide(flipBeach(beach), scoops.map(flipScoop)).left).toBeGreaterThanOrEqual(50)
  })
})

describe('which beach a date gets', () => {
  it('is the same every time, and starts on the first day', () => {
    expect(dailyFor(FIRST_DAILY)).toBe(DAILIES[0])
    expect(dailyFor('2026-12-25')).toBe(DAILIES[1])
    expect(dailyFor('2026-12-23')).toBeUndefined()
  })

  it('goes round again in a mirror after a hundred days, then the first way', () => {
    expect(dailyFor('2027-04-03')).toEqual(flipBeach(DAILIES[0]!))
    expect(dailyFor('2027-07-12')).toEqual(DAILIES[0])
  })

  it('is free today, and past ones come with the purchase', () => {
    const paid = { ...newSave(), unlocked: true }

    expect(canPlayDaily(newSave(), TODAY, TODAY)).toBe(true)
    expect(canPlayDaily(newSave(), '2027-01-04', TODAY)).toBe(false)
    expect(canPlayDaily(paid, '2027-01-04', TODAY)).toBe(true)
    expect(canPlayDaily(paid, '2027-01-06', TODAY)).toBe(false)
    expect(pastDailies('2026-12-27')).toEqual(['2026-12-26', '2026-12-25', '2026-12-24'])
  })
})

describe('the mates’ table', () => {
  const beach = dailyFor(TODAY)!
  const answer = solutions[beach.id]!.scoops.map(byHand)
  const mine = dailyTideFinished(keepDailyDigging({ ...newSave(), name: 'Sam' }, TODAY, answer), TODAY, beach, answer, playTide(beach, answer))

  it('works a mate’s result out from their scoops, the same as their phone did', () => {
    const { left } = playTide(beach, answer)

    expect(checkResult({ name: 'Priya', date: TODAY, digging: writeScoops(answer) })).toEqual({ name: 'Priya', scoops: answer.length, left, stars: 3 })
    expect(resultToSend(mine, TODAY)).toEqual({ name: 'Sam', date: TODAY, digging: writeScoops(answer) })
  })

  it('will not take a result that cannot be right', () => {
    const digging = writeScoops(answer)

    expect(checkResult({ name: 'Priya', date: '2026-01-01', digging })).toBeUndefined()
    expect(checkResult({ name: 'Priya', date: 'yesterday', digging })).toBeUndefined()
    expect(checkResult({ name: 'Priya', date: TODAY, digging: 'AAAAAAA' })).toBeUndefined()
    expect(checkResult({ name: '   ', date: TODAY, digging })).toBeUndefined()
  })

  it('puts fewest scoops first, then the driest, then whoever lasted longest', () => {
    const row = (name: string, scoops: number, left: number, lostOn?: number) => ({ name, scoops, left, stars: 1, ...(lostOn ? { lostOn } : {}) })
    const mates = [row('Dad', 0, 0, 4), row('Marcus', 9, 82), row('Priya', 1, 33), row('Jo', 0, 0, 2), row('Al', 9, 90)]
    const save = mates.reduce((sofar, mate) => addMate(sofar, TODAY, mate), mine)

    expect(tableFor(save, TODAY).map(({ name }) => name)).toEqual(['Priya', 'Sam', 'Al', 'Marcus', 'Dad', 'Jo'])
  })

  it('keeps one row for each mate, their best', () => {
    const first = addMate(newSave(), TODAY, { name: 'Priya', scoops: 4, left: 60, stars: 2 })
    const worse = addMate(first, TODAY, { name: 'Priya', scoops: 6, left: 90, stars: 2 })
    const better = addMate(worse, TODAY, { name: 'Priya', scoops: 3, left: 30, stars: 1 })

    expect(worse).toBe(first)
    expect(better.mates[TODAY]).toEqual([{ name: 'Priya', scoops: 3, left: 30, stars: 1 }])
  })

  it('leaves clean sand for another go, and keeps the last one for its clip', () => {
    expect(dailyDiggingOn(mine, TODAY)).toEqual([])
    expect(dailyLastDiggingOn(mine, TODAY)).toEqual(answer)
  })

  it('shows the wave somebody went on until they save a castle', () => {
    const lost = dailyTideFinished({ ...newSave(), name: 'Sam' }, TODAY, beach, [], playTide(beach, []))

    expect(tableFor(lost, TODAY)).toMatchObject([{ name: 'Sam', left: 0, isYou: true }])
    expect(dailyRecordOf(lost, TODAY).lostOn).toBeGreaterThan(0)
    expect(tableFor(dailyTideFinished(lost, TODAY, beach, answer, playTide(beach, answer)), TODAY)).toMatchObject([{ scoops: answer.length, stars: 3 }])
  })
})

describe('a name for the table', () => {
  it('is tidied up, and has to have something in it', () => {
    expect(tidyName('  Mary   Ann ')).toBe('Mary Ann')
    expect(tidyName('Zoë')).toBe('Zoë')
    expect(tidyName('A\u202Ebc')).toBe('A bc')
    expect(tidyName(' \n ')).toBeUndefined()
    expect(tidyName('Bartholomew Ferdinand')).toBe('Bartholomew Ferd')
  })
})
