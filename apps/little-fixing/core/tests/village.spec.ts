import { describe, expect, it } from 'vitest'
import { village } from '../src/rules/village'

const parts = village.parts.map(({ id }) => id)

describe('the village', () => {
  it('has 60 parts, three everyday things, and a different name in the save for each', () => {
    // 1. Set up: everything that can come off a printer
    const everything = [...parts, ...village.everyday.map(({ id }) => id)]

    // 2. Do one thing: count the names
    const names = new Set(everything)

    // 3. Check: none is used twice, so an order for one is never filled with another
    expect([parts.length, village.everyday.length, names.size]).toEqual([60, 3, 63])
  })

  it('only ever waits for parts that exist', () => {
    // 1. Set up: every part and every thing on a counter that waits for another part
    const waits = [...village.parts.flatMap(({ needs }) => needs), ...village.gear.flatMap(({ needs }) => needs ?? [])]

    // 2. Do one thing: look for one that is not in the village
    const missing = waits.filter(id => !parts.includes(id))

    // 3. Check: there is none
    expect(missing).toEqual([])
  })

  it('has a way into every place of work, each bigger than the last', () => {
    // 1. Set up: the areas something opens, and the one you start in
    const areas = ['home', ...village.parts.flatMap(({ opens }) => opens ?? [])]

    // 2. Do one thing: look at the places in the order you buy them
    const sizes = village.places.map(({ printers }) => printers)

    // 3. Check: you can get to them all, and moving never leaves a printer with nowhere to go
    expect(village.places.filter(({ area }) => !areas.includes(area))).toEqual([])
    expect(sizes).toEqual([2, 4, 8, 12, 18, 24])
  })
})
