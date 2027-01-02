import { describe, expect, it } from 'vitest'
import { BALANCE, coursesThrough, crewPower, daveAt, depthAt, dig, findIn, FINDS, isThrough, nextMilestone, payBonus, PLACES, settle, SHELF_IDS, SITES, steadyPower, tap, tapPower, toolPower } from '../src'
import { digWith, MINUTE } from './helpers'

describe('the hole digs itself', () => {
  it('goes down with nobody touching it, and pays for the ground', () => {
    const { state, earned } = settle(digWith(), BALANCE, 10 * MINUTE)
    expect(state.course).toBeGreaterThan(3)
    expect(earned).toBeGreaterThan(0)
    expect(state.money).toBeCloseTo(earned, 6)
  })

  it('digs the same in one go as in many', () => {
    const before = digWith({ hurry: 100, crew: { ...digWith().crew, mole: 12, dogs: 4 } })
    const once = settle(before, BALANCE, 2 * MINUTE)
    let many = { state: before, earned: 0 }
    for (let n = 0; n < 1200; n++) {
      const next = settle(many.state, BALANCE, 100)
      many = { state: next.state, earned: many.earned + next.earned }
    }
    expect(many.state.course).toBe(once.state.course)
    expect(many.earned / once.earned).toBeCloseTo(1, 4)
    expect(many.state.shelf).toEqual(once.state.shelf)
  })

  it('changes nothing when there is nothing to do', () => {
    const last = coursesThrough(BALANCE, SITES[0]!)
    const before = digWith({ course: last, deepest: last })
    expect(dig(before, BALANCE, 1e9).state).toBe(before)
  })

  it('stops at the other side, and says so once', () => {
    const last = coursesThrough(BALANCE, SITES[0]!)
    const before = digWith({ course: last - 2, deepest: last - 2, dave: 60 })
    const { state, events } = dig(before, BALANCE, 1e200)
    expect(state.course).toBe(last)
    expect(isThrough(state, BALANCE)).toBe(true)
    expect(events.filter(event => event.kind === 'through')).toHaveLength(1)
    expect(depthAt(BALANCE, last)).toBeGreaterThanOrEqual(12_742_000)
  })
})

describe('tapping', () => {
  it('digs at once, and hurries everybody up', () => {
    const before = digWith({ crew: { ...digWith().crew, mole: 5 } })
    const after = tap(before, BALANCE)
    expect(after.earned).toBeGreaterThan(0)
    let hurried = before
    for (let n = 0; n < 30; n++)
      hurried = tap(hurried, BALANCE).state
    expect(hurried.hurry).toBe(BALANCE.hurry.full)
    const calm = settle({ ...hurried, hurry: 0 }, BALANCE, 1000).earned
    expect(settle(hurried, BALANCE, 1000).earned).toBeGreaterThan(calm * 1.9)
  })

  it('stays worth doing when the crew is enormous', () => {
    const crew = { ...digWith().crew, maureen: 50 }
    const state = digWith({ crew, kit: ['gloves'], gear: { tool: 0, bucket: 0, grease: 10 } })
    expect(tapPower(state, BALANCE) * 3).toBeGreaterThan(steadyPower(state, BALANCE) * 0.3)
  })

  it('brings out a big lump about as often as it says', () => {
    let state = digWith()
    let lumps = 0
    for (let n = 0; n < 3000; n++) {
      const result = tap(state, BALANCE)
      lumps += result.lump ? 1 : 0
      state = { ...result.state, course: 0, worn: 0 }
    }
    expect(lumps / 3000).toBeGreaterThan(BALANCE.lump.chance * 0.75)
    expect(lumps / 3000).toBeLessThan(BALANCE.lump.chance * 1.25)
  })
})

describe('what is in the ground', () => {
  it('is the same every time anybody looks', () => {
    const look = () => Array.from({ length: 200 }, (_, course) => findIn(BALANCE, 7, 2, course)?.id)
    expect(look()).toEqual(look())
    expect(look()).not.toEqual(Array.from({ length: 200 }, (_, course) => findIn(BALANCE, 8, 2, course)?.id))
  })

  it('has the promised things in the first hole', () => {
    expect(findIn(BALANCE, 99, 0, 2)?.id).toBe('marbles')
    expect(findIn(BALANCE, 99, 0, 5)?.id).toBe('teapot')
  })

  it('always has something that could turn up, all the way down', () => {
    for (let course = 3; course < coursesThrough(BALANCE, SITES[0]!); course++)
      expect(FINDS.some(find => course >= find.from && course <= find.to), `course ${course}`).toBe(true)
  })

  it('has sixty things on nine shelves, each named once', () => {
    expect(FINDS).toHaveLength(60)
    expect(new Set(FINDS.map(find => find.id)).size).toBe(60)
    expect(new Set(FINDS.map(find => find.shelf))).toEqual(new Set(SHELF_IDS))
  })

  it('pays more for everything as the shelf fills', () => {
    expect(payBonus(digWith({ shelf: { teapot: 4, gnome: 1 } }), BALANCE)).toBeCloseTo(1 + 3 * BALANCE.finds.starPay)
  })

  it('has every place on the way down somewhere the hole goes', () => {
    for (const place of PLACES)
      expect(place.metres).toBeLessThan(SITES.find(site => site.id === place.site)!.metres)
  })
})

describe('dave', () => {
  it('is always a bit deeper, by more each time', () => {
    const gaps = Array.from({ length: 20 }, (_, passes) => daveAt(BALANCE, passes + 1) - daveAt(BALANCE, passes))
    expect(daveAt(BALANCE, 0)).toBe(BALANCE.dave.first)
    for (let n = 1; n < gaps.length; n++)
      expect(gaps[n]).toBeGreaterThanOrEqual(gaps[n - 1]!)
  })

  it('pays up when he is overtaken, and is ahead again straight away', () => {
    const before = digWith({ course: 7, deepest: 7 })
    const { state, events } = dig(before, BALANCE, 800)
    expect(events.some(event => event.kind === 'dave')).toBe(true)
    expect(state.dave).toBe(1)
    expect(daveAt(BALANCE, state.dave)).toBeGreaterThan(state.course)
  })
})

describe('getting better', () => {
  it('makes each new tool a real step up', () => {
    const { levels, better } = BALANCE.tool
    for (let tool = 0; tool < 9; tool++) {
      const before = toolPower(BALANCE, (tool + 1) * levels - 1)
      const after = toolPower(BALANCE, (tool + 1) * levels)
      expect(after).toBeGreaterThan(before)
      expect(after / toolPower(BALANCE, tool * levels)).toBeCloseTo(better)
    }
  })

  it('doubles one of the crew at each milestone', () => {
    const power = (level: number) => crewPower(digWith({ crew: { ...digWith().crew, mole: level } }), BALANCE, 'mole')
    expect(power(10) / power(9)).toBeCloseTo(2 * 10 / 9)
    expect(nextMilestone(BALANCE, 0)).toBe(10)
    expect(nextMilestone(BALANCE, 10)).toBe(25)
    expect(nextMilestone(BALANCE, 50)).toBe(75)
    expect(power(75) / power(74)).toBeCloseTo(2 * 75 / 74)
  })
})
