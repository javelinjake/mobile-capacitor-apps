import { describe, expect, it } from 'vitest'
import { answerTrouble, BANDS, billCost, bookBands, canHire, clockOf, DAYS, nextDay, onStage, openGates, packWeekend, readWeekend, starsFor, startWeekend, step, TROUBLES } from '../src/index'
import { meetTrouble, planTroubles } from '../src/trouble'
import { addStall, openField, run } from './helpers'

describe('a day', () => {
  // 64 is three stars, and 63.9 is not.
  it('gives stars at 45, 55 and 64', () => {
    expect([0.64, 0.639, 0.55, 0.549, 0.45, 0.449].map(starsFor)).toEqual([3, 2, 2, 1, 1, 0])
  })

  it('runs from two in the afternoon to eleven at night', () => {
    expect(clockOf(0)).toBe(14 * 60)
    expect(clockOf(182)).toBe(23 * 60)
    expect(clockOf(220)).toBe(23 * 60)
  })

  it('will not book three bands you cannot pay for', () => {
    const w = startWeekend({ seed: 3 })
    const cost = billCost(w, [1, 1, 1])
    w.money = cost - 1
    expect(bookBands(w, [1, 1, 1])).toBe(false)
    expect(w.phase).toBe('book')
    w.money = cost
    expect(bookBands(w, [1, 1, 1])).toBe(true)
    expect(w.money).toBe(0)
  })

  it('offers two bands a slot, all different, and none you have had', () => {
    for (let seed = 1; seed < 30; seed++) {
      const w = startWeekend({ seed })
      const had: number[] = []
      for (const day of [0, 1, 2]) {
        const offered = w.offers.flat()
        expect(new Set(offered).size).toBe(6)
        expect(offered.filter(band => had.includes(band) && BANDS[band]!.pull !== 5 && BANDS[band]!.pull !== 1)).toEqual([])
        w.money = 9999
        bookBands(w, [0, 1, 0])
        had.push(...w.bill)
        w.phase = 'night'
        if (day < 2)
          nextDay(w)
      }
    }
  })

  it('pays for tomorrow’s tickets overnight and dries the field a little', () => {
    const w = startWeekend({ seed: 3 })
    w.mud.fill(0.5)
    w.phase = 'night'
    const before = w.money
    expect(nextDay(w)).toBe(true)
    expect(w.money - before).toBe(DAYS[1].tickets)
    expect(w.mud[0]).toBeCloseTo(0.425)
  })

  it('wants four stars and £9,000 for the hill', () => {
    expect(canHire(1, 3, 20_000)).toBe('stars')
    expect(canHire(1, 4, 8_999)).toBe('money')
    expect(canHire(1, 4, 9_000)).toBe('yes')
    expect(canHire(0, 0, 0)).toBe('yes')
  })
})

describe('bands', () => {
  const at = (id: string) => BANDS.findIndex(band => band.id === id)

  it('start ten minutes late if they always do, and are better in the rain if they say so', () => {
    const w = openField()
    w.bill = [at('contraflow'), at('damp'), at('sheila')]
    w.t = 15
    expect(onStage(w).on).toBe(false)
    w.t = 25
    expect(onStage(w)).toMatchObject({ on: true, pull: 0.4 })
    w.t = 80
    expect(onStage(w).pull).toBeCloseTo(0.65)
  })
})

describe('trouble', () => {
  // Three days, two a day, never the same twice; and nothing that a band on the bill rules out.
  it('comes twice a day, never the same one twice in a weekend, and always makes sense', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const w = startWeekend({ seed })
      addStall(w, 'chips', 7, 14)
      w.bill = [0, BANDS.findIndex(band => band.twist === 'tow'), BANDS.findIndex(band => band.twist === 'power')]
      for (let day = 0; day < 3; day++) {
        w.tick++
        planTroubles(w)
        expect(w.due).toHaveLength(2)
      }
      const had = w.hadTroubles.map(i => TROUBLES[i]!.id)
      expect(new Set(had).size).toBe(6)
      expect(had).not.toContain('van')
      expect(had).not.toContain('power')
    }
  })

  // Every way out of every trouble, tried on a busy field. None of them may break it, and none may leave the music off.
  it.each(TROUBLES.flatMap((trouble, i) => ([0, 1] as const).map(way => [trouble.id, way, i] as const)))('%s, way %i, leaves a day that still finishes', (_, way, trouble) => {
    const w = startWeekend({ seed: 11 })
    addStall(w, 'chips', 7, 14)
    bookBands(w, [0, 0, 0])
    openGates(w)
    w.due = [{ trouble, t: 40 }]
    const events = run(w, 44, () => w.asking >= 0)
    // The headliner's loos are only asked about if there is a block open to move.
    if (w.asking < 0) {
      w.stalls.forEach(stall => Object.assign(stall, { shut: false }))
      meetTrouble(w)
    }
    expect(w.asking).toBe(trouble)
    expect(step(w, events)).toBe('trouble')
    const before = w.money
    expect(answerTrouble(w, way, events)).toMatchObject({ trouble, way })
    expect(before - w.money).toBeCloseTo(TROUBLES[trouble]!.ways[way].cost, 5)
    run(w, 12)
    w.t = Math.max(w.t, 172)
    run(w, 60, () => w.phase === 'night')
    expect(w.phase).toBe('night')
    expect(w.people.every(person => person.gone)).toBe(true)
    expect(w.mood).toBeGreaterThanOrEqual(0)
  })

  it('fines you £500 if the council find a block of loos shut', () => {
    const w = startWeekend({ seed: 11 })
    bookBands(w, [0, 0, 0])
    openGates(w)
    w.jobs.push({ id: 9, type: 'loos', stall: 0, x: 5, y: 5, done: 0, takes: 7, sent: false, since: 0 })
    w.asking = TROUBLES.findIndex(({ id }) => id === 'inspector')
    const before = w.money
    expect(answerTrouble(w, 0, [])?.ending).toBe('fined')
    expect(w.money).toBe(before - 500)
  })
})

describe('saving', () => {
  it('comes back to the same moment, and carries on from it', () => {
    const w = startWeekend({ seed: 8 })
    bookBands(w, [0, 0, 0])
    openGates(w)
    w.due = []
    run(w, 40)
    const back = readWeekend(packWeekend(w))!
    expect(back.t).toBeCloseTo(w.t, 3)
    expect(back.money).toBe(w.money)
    expect(back.people).toHaveLength(110)
    run(back, 200, () => back.phase === 'night')
    expect(back.results).toHaveLength(1)
  })

  it('turns down anything that is not a weekend', () => {
    for (const text of [null, '', 'no', '{}', '[]', 'null', '{"version":1}', packWeekend(startWeekend({ seed: 1 })).replace('"version":1', '"version":0')])
      expect(readWeekend(text)).toBeNull()
  })
})
