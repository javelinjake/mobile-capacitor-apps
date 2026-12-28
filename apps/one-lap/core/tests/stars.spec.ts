import type { StarsOn } from '../src'
import { describe, expect, it } from 'vitest'
import { CUPS, feelOf, isLevelOpen, levelAfter, levelById, LEVELS, levelsOf, nextStar, openedBy, placeAt, problemsWith, replay, slowed, starsFor, starsInCup, starTimes, trailOf } from '../src'
import { harbourHairpins } from './tracks'

const quick = harbourHairpins.quick.normal
const times = starTimes(quick.steps)

describe('stars', () => {
  it('come at whole tenths of a second, each harder than the last', () => {
    expect(starTimes(2781)).toEqual([4176, 3480, 2916])
    expect(times.every((time, i) => time % 12 === 0 && (i === 0 || time < times[i - 1]!))).toBe(true)
  })

  it('go to a lap in exactly the time, and not to one a step slower', () => {
    expect([times[0] + 1, times[0], times[1] + 1, times[1], times[2] + 1, times[2], 1].map(steps => starsFor(steps, times))).toEqual([0, 1, 1, 2, 2, 3, 3])
  })

  it('never go to a car nobody steers', () => {
    expect(starsFor(replay(harbourHairpins, [])!, times)).toBe(0)
    expect(starsFor(quick.steps, times)).toBe(3)
  })

  it('always have one more to go for, until there are three', () => {
    expect(nextStar(null, times)).toEqual({ stars: 1, steps: times[0] })
    expect(nextStar(times[0] + 1, times)).toEqual({ stars: 1, steps: times[0] })
    expect(nextStar(times[0], times)).toEqual({ stars: 2, steps: times[1] })
    expect(nextStar(times[2], times)).toBeNull()
  })
})

describe('the pace car', () => {
  const trail = trailOf(harbourHairpins, quick.changes)!
  const pace = slowed(trail, times[0])

  it('gets round in exactly the star\'s time, over the same road', () => {
    expect(pace.steps).toBe(times[0])
    expect(pace.reached.at(-1)).toBe(times[0])
    expect(placeAt(pace, 0)).toEqual(placeAt(trail, 0))
    expect(placeAt(pace, times[0])).toEqual(placeAt(trail, trail.steps))
    // Halfway through its lap it is where the quick car was halfway through its own.
    const [half, was] = [placeAt(pace, times[0] / 2), placeAt(trail, Math.round(trail.steps / 2))]
    expect(Math.hypot(half.x - was.x, half.y - was.y)).toBeLessThan(3)
  })

  it('reaches every point in order', () => {
    expect([...pace.reached].every((at, i, all) => i === 0 || at >= all[i - 1]!)).toBe(true)
  })
})

describe('cups', () => {
  /** Somebody with these stars and no others. */
  const having = (stars: Record<string, number>): StarsOn => id => stars[id] ?? null
  const open = (stars: Record<string, number>) => LEVELS.filter(level => isLevelOpen(level, having(stars))).map(level => level.id)

  it('are five of ten tracks, each called by its cup and number', () => {
    expect(LEVELS).toHaveLength(50)
    expect(levelById('village-3')).toEqual({ id: 'village-3', cup: CUPS[0], number: 3 })
    expect(['2026-12-24', 'village-11', 'village', 'constructor', 7, null].map(levelById)).toEqual([null, null, null, null, null, null])
    expect([feelOf('village-3'), feelOf('forest-1'), feelOf('2026-12-21')]).toEqual(['Quick and open', 'Long and fiddly', 'Quick and open'])
    expect(levelAfter(levelById('village-10')!)?.id).toBe('harbour-1')
    expect(levelAfter(levelById('forest-10')!)).toBeNull()
  })

  it('start with one track open, and a star opens the next', () => {
    expect(open({})).toEqual(['village-1'])
    // Round, and too slow for a star.
    expect(open({ 'village-1': 0 })).toEqual(['village-1'])
    expect(open({ 'village-1': 1 })).toEqual(['village-1', 'village-2'])
  })

  it('open the next cup at 18 stars, wherever in the cup they came from', () => {
    const six = Object.fromEntries(levelsOf(CUPS[0]!).slice(0, 6).map(({ id }) => [id, 3]))
    expect(starsInCup(CUPS[0]!, having(six))).toBe(18)
    expect(open(six)).toContain('harbour-1')
    expect(open(six)).not.toContain('harbour-2')
    expect(open({ ...six, 'village-6': 2 })).not.toContain('harbour-1')
    expect(openedBy(levelById('harbour-1')!)).toEqual(levelsOf(CUPS[0]!))
  })

  it('never close a track somebody has driven', () => {
    expect(open({ 'town-4': 0 })).toEqual(['village-1', 'town-4'])
  })
})

describe('checking a track', () => {
  const track = { id: '2026-12-24', ...harbourHairpins }

  it('finds nothing wrong with a good one', () => {
    expect(problemsWith(track)).toEqual([])
  })

  it('notices a quick lap that is not for this road, or gives stars away', () => {
    expect(problemsWith({ ...track, quick: { ...track.quick, normal: { ...quick, steps: quick.steps - 1 } } }).join(' ')).toContain('takes')
    expect(problemsWith({ ...track, quick: { ...track.quick, normal: { steps: replay(track, [])!, changes: [] } } }).join(' ')).toContain('nobody steers')
  })
})
