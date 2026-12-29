import type { FieldEvent } from '../src/index'
import { describe, expect, it } from 'vitest'
import { bookBands, churn, FUN, openGates, pullOut, sendTractor, SLIDE, startWeekend, totalMud, whatIsAt } from '../src/index'
import { addPerson, addStall, lineUp, openField, run } from './helpers'

describe('getting stuck', () => {
  it('holds people fast in deep mud until you pull them out, and they are happier for it', () => {
    const w = openField()
    churn(w, 4, 10, 11, 14, 1)
    const person = addPerson(w, 7, 12, { stuck: FUN.stuckFor, think: 99, mood: 0.4 })
    run(w, 1)
    expect([person.x, person.y]).toEqual([7, 12])
    const before = person.mood
    const events: FieldEvent[] = []
    expect(pullOut(w, person.id, events)).toBe(true)
    expect(person.mood).toBeGreaterThan(before + 0.15)
    expect(events[0]).toMatchObject({ kind: 'pop', run: 1 })
    // Nobody can be pulled out twice.
    expect(pullOut(w, person.id, events)).toBe(false)
  })

  it('counts pulls close together as a run, and starts again after a rest', () => {
    const w = openField()
    const events: FieldEvent[] = []
    const stuck = [0, 1, 2, 3].map(i => addPerson(w, 3 + i * 2, 12, { stuck: 99, think: 99 }))
    pullOut(w, stuck[0]!.id, events)
    run(w, 1)
    pullOut(w, stuck[1]!.id, events)
    run(w, FUN.runWithin + 1)
    pullOut(w, stuck[2]!.id, events)
    expect(events.filter(({ kind }) => kind === 'pop')).toMatchObject([{ run: 1 }, { run: 2 }, { run: 1 }])
    expect(w.tally.bestRun).toBe(2)
  })

  // A thumb is bigger than a person. A sign beats a person, and near enough is near enough.
  it('knows what a tap meant', () => {
    const w = openField()
    const person = addPerson(w, 7, 12, { stuck: 10 })
    expect(whatIsAt(w, 7.6, 11.4)).toEqual({ kind: 'stuck', id: person.id })
    expect(whatIsAt(w, 2, 6)).toBeNull()
    w.jobs.push({ id: 77, type: 'loos', stall: 0, x: 7.2, y: 12, done: 0, takes: 7, sent: false, since: 0 })
    expect(whatIsAt(w, 7, 12)).toEqual({ kind: 'job', id: 77 })
  })
})

describe('the bog in the gateway', () => {
  // The first thing anybody does is walk through it, so there is somebody to pull out before the first song.
  it.each([1, 2, 3, 4, 5])('has somebody stuck in the first half minute, weekend %i', (seed) => {
    const w = startWeekend({ seed })
    bookBands(w, [0, 0, 0])
    openGates(w)
    const events = run(w, 30, () => w.asking >= 0)
    expect(events.filter(({ kind }) => kind === 'stuck').length).toBeGreaterThanOrEqual(3)
  })

  it('can be ploughed away in a couple of goes', () => {
    const w = startWeekend({ seed: 1 })
    bookBands(w, [0, 0, 0])
    openGates(w)
    const before = totalMud(w)
    for (const y of [17.4, 18.4]) {
      sendTractor(w, [[12, y], [7, y], [0.2, y]])
      run(w, 12)
    }
    expect(totalMud(w)).toBeLessThan(before * 0.5)
  })
})

describe('the slide', () => {
  it('uses a bit of mud each go and leaves people brown and delighted', () => {
    const w = openField()
    const slide = addStall(w, 'slide', 6, 12)
    slide.fill = 0.8
    const [first] = lineUp(w, slide, 2, { mood: 0.5 })
    const events = run(w, 8, () => slide.uses >= 2)
    expect(slide.fill).toBeCloseTo(0.8 - SLIDE.perRide * 2, 2)
    expect(first!.muck).toBe(1)
    // They come out at the bottom, not back at the top.
    expect(first!.y).toBeGreaterThan(slide.gy + 3)
    expect(first!.mood).toBeGreaterThan(0.7)
    expect(first!.glad).toBeGreaterThan(30)
    expect(events.filter(({ kind }) => kind === 'ride')).toHaveLength(2)
  })

  it('stops when it runs out of mud', () => {
    const w = openField()
    const slide = addStall(w, 'slide', 6, 12)
    slide.fill = 0
    lineUp(w, slide, 2)
    run(w, 10)
    expect(slide.uses).toBe(0)
  })
})

describe('belly flops', () => {
  it('happen in the rain, in deep mud, to people having a lovely time', () => {
    const w = openField()
    w.t = 76
    churn(w, 3, 3, 12, 9, 1)
    for (let i = 0; i < 60; i++)
      addPerson(w, 4 + i % 8, 4 + Math.floor(i / 8) * 0.5, { to: 0, mood: 1, glad: 60 })
    const events = run(w, 14)
    const flops = events.filter(({ kind }) => kind === 'flop')
    expect(flops.length).toBeGreaterThan(1)
    expect(w.tally.flops).toBe(flops.length)
  })
})
