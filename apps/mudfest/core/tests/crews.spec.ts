import type { FieldEvent } from '../src/index'
import { describe, expect, it } from 'vitest'
import { addJob, churn, KIT, sendCrew, squareMud, throwStraw } from '../src/index'
import { addStall, lineUp, openField, run } from './helpers'

describe('loos and crews', () => {
  // Twenty-two goes, then they shut, the whole line leaves, and a yellow sign goes up.
  it('shuts the loos after 22 goes', () => {
    const w = openField()
    const loos = addStall(w, 'loos', 6, 12)
    lineUp(w, loos, 30, { full: 0.95 })
    const events = run(w, 60, () => loos.shut)
    expect(loos.uses).toBe(KIT.loos.holds)
    expect(loos.line).toEqual([])
    expect(w.jobs).toMatchObject([{ type: 'loos', stall: loos.id, sent: false }])
    expect(events.filter(({ kind }) => kind === 'full')).toHaveLength(1)
  })

  it('sends the nearest crew, which takes seven seconds once it is there', () => {
    const w = openField()
    const loos = addStall(w, 'loos', 6, 12)
    loos.shut = true
    const job = addJob(w, 'loos', loos)
    w.crews[2]!.x = 8
    w.crews[2]!.y = 14
    expect(sendCrew(w, job)).toBe(true)
    expect(w.crews.map(crew => crew.job > 0)).toEqual([false, false, true])
    run(w, 30, () => job.done > 0)
    const there = w.t
    run(w, 30, () => !loos.shut)
    expect(w.t - there).toBeCloseTo(7, 0)
    expect(loos.uses).toBe(0)
    expect(w.jobs).toEqual([])
  })

  it('leaves the sign up when all three are busy', () => {
    const w = openField()
    const jobs = [4, 7, 10, 12].map(x => addJob(w, 'sheep', [x, 12]))
    expect(jobs.map(job => sendCrew(w, job))).toEqual([true, true, true, false])
    expect(w.jobs).toHaveLength(4)
    expect(throwStraw(w, 5, 5)).toBe('busy')
  })

  it('throws straw for £40, if you have £40', () => {
    const w = openField()
    churn(w, 5, 11, 8, 14, 1)
    expect(throwStraw(w, 6.5, 12.5)).toBe('sent')
    expect(w.money).toBe(100_000 - 40)
    run(w, 30, () => w.jobs.length === 0)
    expect(squareMud(w, 6, 12)).toBeLessThan(0.3)
    w.money = 39
    expect(throwStraw(w, 6.5, 12.5)).toBe('money')
  })

  // The meadow's crews use the bridges like everybody else.
  it('walks crews round things, not through them', () => {
    const w = openField()
    for (let x = 0; x < 13; x++)
      w.solid[12 * 15 + x] = 1
    sendCrew(w, addJob(w, 'sheep', [3, 6]))
    const events: FieldEvent[] = run(w, 40, () => {
      expect(w.solid[Math.floor(w.crews[0]!.y) * 15 + Math.floor(w.crews[0]!.x)]).toBe(0)
      return w.jobs.length === 0
    })
    expect(events.some(({ kind }) => kind === 'done')).toBe(true)
  })
})
