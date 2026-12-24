import type { Scoop } from '../src'
import { describe, expect, it } from 'vitest'
import { DOWN, flipBeach, makeScoop, movesSand, percentLeft, playTide, readScoops, shapeSand, SHORE, starsFor, towersStanding, WatchedTide, writeScoops } from '../src'
import { tidyLayouts } from '../src/solve/tidy-layouts'
import { flip, plainBeach } from './test-helpers'

const LONGEST = 70
const lengthOf = ({ x1, y1, x2, y2 }: Scoop) => Math.hypot(x2 - x1, y2 - y1)

describe('a scoop', () => {
  it('stops growing at seventy units, however far the finger goes', () => {
    const scoop = makeScoop({ x: 100, y: 400 }, { x: 380, y: 200 }, false)

    expect(lengthOf(scoop)).toBeLessThanOrEqual(LONGEST)
    expect(lengthOf(scoop)).toBeGreaterThan(LONGEST - 3)
  })

  it('is never too long to go in a link, whichever way it was dragged', () => {
    for (let angle = 0; angle < 360; angle += 3) {
      const scoop = makeScoop({ x: 195.4, y: 380.6 }, { x: 195 + 300 * Math.cos(angle), y: 380 + 300 * Math.sin(angle) }, true)
      expect(readScoops(writeScoops([scoop]))).toEqual([scoop])
    }
  })

  it('is a round lump when the finger does not move', () => {
    expect(makeScoop({ x: 120, y: 300 }, { x: 120, y: 300 }, false)).toEqual({ dig: false, x1: 120, y1: 300, x2: 120, y2: 300 })
  })

  it('stays on the sand when it starts or ends in the sea', () => {
    const { y1, y2 } = makeScoop({ x: 120, y: 20 }, { x: 120, y: 10 }, true)

    expect([y1, y2]).toEqual([SHORE, SHORE])
  })

  it('is not charged for when it is all on the castle or on a rock', () => {
    const beach = { ...plainBeach(), rocks: [{ x: 80, y: 300, r: 40 }] }
    const onCastle = makeScoop(beach.castle, beach.castle, false)
    const onRock = makeScoop({ x: 80, y: 300 }, { x: 82, y: 300 }, true)
    const onSand = makeScoop({ x: 250, y: 300 }, { x: 300, y: 300 }, false)

    expect(movesSand(beach, [], onCastle)).toBe(false)
    expect(movesSand(beach, [], onRock)).toBe(false)
    expect(movesSand(beach, [], onSand)).toBe(true)
    expect(movesSand(beach, [onSand], onSand)).toBe(false)
  })

  it('can be undone ten times, back to the untouched beach', () => {
    const beach = plainBeach()
    const scoops = Array.from({ length: 10 }, (_, index) => makeScoop({ x: 40 + index * 30, y: 300 }, { x: 70 + index * 30, y: 340 }, index % 2 === 0))
    const undone = scoops.reduce(left => left.slice(0, -1), scoops)

    expect(shapeSand(beach, scoops).sand.some(height => height !== 0)).toBe(true)
    expect(shapeSand(beach, undone)).toEqual(shapeSand(beach, []))
  })
})

describe('scoops written down', () => {
  const ten = Array.from({ length: 10 }, (_, index) => makeScoop({ x: index * 40, y: 140 + index * 45 }, { x: index * 40 + 37, y: 150 + index * 45 }, index % 3 === 0))

  it('come back exactly as they were', () => {
    expect(readScoops(writeScoops(ten))).toEqual(ten)
    expect(readScoops(writeScoops([]))).toEqual([])
  })

  it('fit in a link', () => {
    expect(writeScoops(ten)).toMatch(/^[\w-]{65}$/)
  })

  it('are refused when somebody has made them up', () => {
    const tooLong: Scoop = { dig: false, x1: 10, y1: 300, x2: 380, y2: 300 }
    const inTheSea: Scoop = { dig: false, x1: 10, y1: 20, x2: 30, y2: 20 }

    expect(readScoops('not scoops!')).toBeUndefined()
    expect(readScoops('AAAA')).toBeUndefined()
    expect(readScoops(writeScoops([tooLong]))).toBeUndefined()
    expect(readScoops(writeScoops([inTheSea]))).toBeUndefined()
    expect(readScoops(writeScoops([...ten, ten[0]!]))).toBeUndefined()
  })
})

describe('the castle', () => {
  it('loses a tower at 80, 60, 40 and 20 percent', () => {
    expect([100, 80, 60, 40, 20].map(left => towersStanding(left).filter(Boolean).length)).toEqual([4, 3, 2, 1, 0])
  })

  it('never says 0% while any of it is standing, or 100% when some of it has gone', () => {
    expect([0, 0.2, 49.5, 99.8, 100].map(percentLeft)).toEqual([0, 1, 50, 99, 100])
  })
})

describe('stars', () => {
  const beach = { best: 4 }

  it('gives one for any castle, two for half of it, and three for half in the best number of scoops', () => {
    expect(starsFor(beach, 0, 3)).toBe(0)
    expect(starsFor(beach, 49.9, 3)).toBe(1)
    expect(starsFor(beach, 50, 5)).toBe(2)
    expect(starsFor(beach, 50, 4)).toBe(3)
    expect(starsFor(beach, 90, 3)).toBe(3)
  })
})

describe('watching a tide', () => {
  const BIG = [2.4, 3, 3.6]
  const wall = makeScoop({ x: 160, y: 380 }, { x: 230, y: 380 }, false)

  it('does not change it', () => {
    const watched = new WatchedTide(plainBeach(), [wall])
    while (!watched.tide.isOver)
      watched.step()

    expect(playTide(plainBeach(), [wall])).toEqual(watched.ending)
  })

  it('says nothing was in the way when nothing was', () => {
    expect(playTide(plainBeach({ waves: BIG }), []).lost).toEqual({ way: 'open', side: 'front' })
  })

  it('has a note for every wave there was', () => {
    const { notes, wave } = playTide(plainBeach(), [wall])

    expect(notes.map(note => note.wave)).toEqual(Array.from({ length: wave }, (_, index) => index + 1))
  })

  it('says when it came over the top', () => {
    const low = [makeScoop({ x: 130, y: 400 }, { x: 199, y: 400 }, false), makeScoop({ x: 190, y: 400 }, { x: 259, y: 400 }, false)]

    expect(playTide(plainBeach({ waves: BIG }), low).lost).toEqual({ way: 'over', side: 'front' })
  })

  it('says which end the water came round, whichever way round the beach is', () => {
    // A rock in front, a dip behind, and walls between them: the way in is round the left-hand end.
    const beach = plainBeach({ castle: { x: 205, y: 450, r: 42 }, waves: [1.6, 2.1, 2.6, 2.9, 3.1], rocks: [{ x: 205, y: 365, r: 32 }], lumps: [{ x: 205, y: 480, r: 120, h: -0.4 }] })
    const walls = tidyLayouts(beach)['a horseshoe of five']!

    expect(playTide(beach, walls).lost).toEqual({ way: 'round', side: 'left' })
    expect(playTide(flipBeach(beach), walls.map(flip)).lost).toEqual({ way: 'round', side: 'right' })
  })

  it('counts a wall that has gone', () => {
    const lump = makeScoop({ x: 195, y: SHORE + 30 }, { x: 195, y: SHORE + 30 }, false)
    const watched = new WatchedTide(plainBeach(), [lump])
    while (!watched.tide.isOver)
      watched.step()

    expect(watched.slumps).toBe(1)
    expect(watched.tide.sand.every(height => height >= 0)).toBe(true)
    expect(watched.tide.sand.length / DOWN).toBe(39)
  })
})
