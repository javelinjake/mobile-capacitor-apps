import type { OnStage } from '../src/index'
import { describe, expect, it } from 'vitest'
import { BANDS, HOME, NOWHERE } from '../src/index'
import { lineSpot } from '../src/lines'
import { wants } from '../src/people'
import { addPerson, addStall, lineUp, openField, run } from './helpers'

const quiet: OnStage = { slot: -1, band: null, on: false, pull: 0, into: 0, left: 0 }
const biggest: OnStage = { slot: 2, band: BANDS.find(band => band.id === 'sheila')!, on: true, pull: 1, into: 10, left: 38 }

describe('lines', () => {
  // Twelve people is four rounds of three at 4.5 seconds, plus a bit of shuffling forward, and £16 a drink.
  it('serves twelve people at a bar in about twenty seconds, for £192', () => {
    const w = openField()
    const bar = addStall(w, 'bar', 7, 11)
    lineUp(w, bar, 12)
    const before = w.money
    run(w, 60, () => bar.uses >= 12)
    expect(w.t).toBeGreaterThan(18)
    expect(w.t).toBeLessThan(23)
    expect(w.money - before).toBe(192)
  })

  // Boring, and the first thing that would break if a line forgot somebody.
  it('never has anybody in two lines, and forgets nobody who leaves one', () => {
    const w = openField()
    const bar = addStall(w, 'bar', 3, 11)
    const chips = addStall(w, 'chips', 10, 11)
    for (let i = 0; i < 40; i++)
      addPerson(w, 4 + i % 8, 13 + i % 4, { dry: 1 + i % 3 * 0.1, food: 1 })
    for (let i = 0; i < 60; i++) {
      run(w, 0.5)
      const all = [...bar.line, ...chips.line]
      expect(new Set(all).size).toBe(all.length)
      for (const person of w.people)
        expect(all.includes(person.id)).toBe(person.queued)
    }
  })

  it('gives up on a line after 26 seconds, crosser than before', () => {
    const w = openField()
    const loos = addStall(w, 'loos', 7, 11)
    const last = lineUp(w, loos, 60, { full: 1.2 }).at(-1)!
    run(w, 25)
    expect(last.queued).toBe(true)
    const before = last.mood
    run(w, 4, () => !last.queued || last.wait < 5)
    expect(last.mood).toBeLessThan(before - 0.05)
  })

  // A chip van in the way turns the line along it; nobody ever stands inside something.
  it('bends a line round whatever is in its way', () => {
    const w = openField()
    const bar = addStall(w, 'bar', 5, 11)
    addStall(w, 'chips', 5, 14)
    for (let place = 0; place < 60; place++) {
      const [x, y] = lineSpot(w, bar, place)
      expect(w.solid[Math.floor(y) * 15 + Math.floor(x)]).toBe(0)
    }
  })
})

describe('mood', () => {
  const person = addPerson(openField(), 7, 7)

  // 56, less 26 for thirst, less 16 for standing in half mud.
  it('adds up to 14 for somebody thirsty in half a square of mud with no band on', () => {
    const { mood } = wants({ ...person, dry: 1.2 }, { watching: false, stage: quiet, going: 0.5, rain: false })
    expect(mood).toBeCloseTo(0.14)
  })

  // The best band there is stops at 105, and a full bladder still takes its 42 off that.
  it('does not let a big band hide a full bladder', () => {
    const { mood } = wants({ ...person, full: 1.2 }, { watching: true, stage: biggest, going: 0, rain: false })
    expect(mood).toBeCloseTo(0.63)
  })

  // Straight off the slide, the same mud costs nothing.
  it('stops minding mud for a while after a good go in it', () => {
    const muddy = { watching: false, stage: quiet, going: 1, rain: false }
    expect(wants({ ...person, glad: 0 }, muddy).mood).toBeLessThan(0.3)
    expect(wants({ ...person, glad: 10 }, muddy).mood).toBeGreaterThan(0.6)
  })
})

describe('going places', () => {
  // The short way is a swamp and the long way is dry, so they take the long one.
  it('goes round the mud when there is a better way', () => {
    const w = openField()
    for (let y = 8 * 4; y < 12 * 4; y++) {
      for (let x = 4 * 4; x < 11 * 4; x++)
        w.mud[y * 60 + x] = 1
    }
    const person = addPerson(w, 7.5, 14, { to: 0, think: 99 })
    let deepest = 0
    run(w, 20, () => {
      if (person.x > 5 && person.x < 10 && person.y > 8.8 && person.y < 11.8)
        deepest++
      return person.y < 7
    })
    expect(person.y).toBeLessThan(8)
    expect(deepest).toBe(0)
  })

  it('sends everybody home at the end', () => {
    const w = openField()
    for (let i = 0; i < 30; i++)
      addPerson(w, 1 + i % 13, 5 + i % 12, { to: NOWHERE })
    w.t = 182
    run(w, 40, () => w.phase !== 'live')
    expect(w.people.every(person => person.gone && person.to === HOME)).toBe(true)
  })
})
