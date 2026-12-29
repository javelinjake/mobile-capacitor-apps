import { describe, expect, it } from 'vitest'
import { churn, sendTractor, squareMud, totalMud, TRACTOR } from '../src/index'
import { addPerson, addStall, openField, run } from './helpers'

function muddyRow() {
  const w = openField()
  churn(w, 3, 12, 12, 13, 1)
  return w
}

describe('the tractor', () => {
  // It clears a line and puts the lot down at the far end. What was there is still there, only somewhere else.
  it('shoves mud along the line and heaps it at the end', () => {
    const w = muddyRow()
    const before = totalMud(w)
    expect(sendTractor(w, [[3, 12.5], [11.5, 12.5]])).toBe(true)
    run(w, 25, () => w.tractor.path.length === 0)
    expect(squareMud(w, 5, 12)).toBeLessThan(0.3)
    expect(squareMud(w, 12, 12)).toBeGreaterThan(0.9)
    expect(totalMud(w)).toBeGreaterThan(before * 0.93)
    expect(totalMud(w)).toBeLessThan(before * 1.05)
  })

  it('loses a load for good through the hedge', () => {
    const w = muddyRow()
    sendTractor(w, [[7, 12.5], [14.8, 12.5]])
    const before = totalMud(w)
    run(w, 25, () => w.tractor.path.length === 0)
    expect(totalMud(w)).toBeLessThan(before - 3)
  })

  it('fills the slide if the line ends there', () => {
    const w = muddyRow()
    const slide = addStall(w, 'slide', 10, 14)
    const before = slide.fill
    sendTractor(w, [[3, 12.5], [9, 12.5], [9.6, 15.5]])
    const events = run(w, 30, () => w.tractor.path.length === 0)
    expect(slide.fill).toBeGreaterThan(before + 0.3)
    expect(events.some(({ kind }) => kind === 'splosh')).toBe(true)
  })

  // Draw straight through a bar and it goes round it.
  it('never drives through anything', () => {
    const w = openField()
    addStall(w, 'bar', 6, 11)
    sendTractor(w, [[7, 15], [7, 8]])
    run(w, 25, () => {
      expect(w.solid[Math.floor(w.tractor.y) * 15 + Math.floor(w.tractor.x)]).toBe(0)
      return w.tractor.path.length === 0
    })
    expect(w.tractor.y).toBeLessThan(9)
  })

  it('will not go further than a tank of diesel', () => {
    const w = openField()
    const zigzag = Array.from({ length: 400 }, (_, i) => [2 + (i % 2) * 10, 5 + i * 0.03] as [number, number])
    sendTractor(w, zigzag)
    expect(w.tractor.path.length / 2).toBeLessThan(TRACTOR.longest / 0.3)
  })

  it('has everybody out of its way, and tows out anybody stuck', () => {
    const w = openField()
    const person = addPerson(w, 7, 15, { stuck: 15, think: 99 })
    sendTractor(w, [[7, 17.5], [7, 12]])
    run(w, 12, () => w.tractor.path.length === 0)
    expect(person.stuck).toBe(0)
  })
})
