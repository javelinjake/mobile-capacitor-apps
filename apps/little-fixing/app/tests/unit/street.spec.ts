import type { Moment } from '@/world/places/types'
import { village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/store'
import { boatAt } from '@/world/places/street-beach'
import { createPigeon } from '@/world/places/street-birds'
import { isCovered } from '@/world/places/street-puddles'
import { createTramClock, isBehindTram, isGone } from '@/world/places/street-tram'

const start = newGame(1).save
const running = { ...start, fitted: Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])) }
const FAR_AWAY = { x: 1, y: 18 }
/** Ten times a second, for as long as it takes. */
const every = (seconds: number) => Array.from({ length: seconds * 10 }, (_, index) => index / 10)

describe('the tram on the high street', () => {
  const watch = (seconds: number, more: Partial<Moment> = {}) => {
    const clock = createTramClock()
    return every(seconds).map(now => clock({ save: running, now, isCalm: false, you: FAR_AWAY, ...more }))
  }

  it('leaves one way and then the other, and is back at the stop every half a minute', () => {
    // 1. Set up: the lever is in, and you are on the promenade
    const seconds = 74

    // 2. Do one thing: watch it for both trips
    const along = watch(seconds)

    // 3. Check: it goes out of sight past the post office, comes back, and goes out of sight towards the harbour
    const gone = along.filter(isGone)
    expect(Math.min(...gone)).toBeLessThan(0)
    expect(Math.max(...gone)).toBeGreaterThan(0)
    expect(along[0]).toBe(0)
    expect(along[380]).toBe(0)
  })

  it('stands at its stop until the lever is in', () => {
    // 1. Set up: day one, with no lever
    // 2. Do one thing: watch it for a minute
    const along = watch(60, { save: start })

    // 3. Check: it has not moved
    expect(new Set(along)).toEqual(new Set([0]))
  })

  it('waits while you stand on the rails in front of it, and goes on when you step off', () => {
    // 1. Set up: you, one tile past the driver's end, while it is about to pull out
    const clock = createTramClock()
    const inFront = { x: 20, y: 15 }
    const held = every(30).map(now => clock({ save: running, now, isCalm: false, you: inFront }))

    // 2. Do one thing: step off the rails
    const after = every(8).map(later => clock({ save: running, now: 30 + later, isCalm: false, you: FAR_AWAY }))

    // 3. Check: it never came through you, and then it left
    expect(Math.min(...held)).toBeGreaterThanOrEqual(-16)
    expect(Math.min(...after)).toBeLessThan(-300)
  })

  it('goes on its way if it is already past you, so nobody can trap it', () => {
    // 1. Set up: you, on the rails where it stands
    // 2. Do one thing: watch it for a trip
    const along = watch(30, { you: { x: 25, y: 14 } })

    // 3. Check: it left
    expect(along.some(isGone)).toBe(true)
  })

  it('stays solid while you stand by its doorway to fit the lever, and lets you see yourself behind it', () => {
    // 1. Set up: beside the driver's end, and the far side of it
    const byTheDoor = [{ x: 20, y: 14 }, { x: 20, y: 15 }, { x: 22, y: 16 }]
    const behind = { x: 25, y: 13 }

    // 2. Do one thing: ask whether it hides you
    const hidden = byTheDoor.map(you => isBehindTram(you, 0))

    // 3. Check: only from behind
    expect(hidden).toEqual([false, false, false])
    expect(isBehindTram(behind, 0)).toBe(true)
  })
})

describe('a pigeon', () => {
  const ground = { x: 250, y: 188 }
  const near = { x: 15, y: 11 }

  it('goes up when you come near, and comes down once you have been gone a while', () => {
    // 1. Set up: a pigeon with nobody about
    const mind = createPigeon({ ground })
    const before = mind({ now: 0, isCalm: false, you: FAR_AWAY })

    // 2. Do one thing: walk up to it, stay, and go away again
    const startled = every(2).map(now => mind({ now: 1 + now, isCalm: false, you: near })).at(-1)
    const sulking = mind({ now: 3.1, isCalm: false, you: FAR_AWAY })
    const back = every(4).map(now => mind({ now: 3.2 + now, isCalm: false, you: FAR_AWAY })).at(-1)

    // 3. Check: down, up, still up, down
    expect([before, startled, sulking, back].map(bird => bird!.up)).toEqual([0, 1, 1, 0])
  })

  it('stays where it is when things should be calm', () => {
    // 1. Set up: a pigeon, with reduced motion on
    const mind = createPigeon({ ground })

    // 2. Do one thing: walk up to it
    const bird = mind({ now: 1, isCalm: true, you: near })

    // 3. Check: it has not gone anywhere
    expect(bird).toEqual({ up: 0, isFlying: false })
  })
})

describe('the sailing boat', () => {
  it('crosses from the harbour side towards your house, slowly', () => {
    // 1. Set up: two moments, ten seconds apart
    const moments = [10, 20].map(now => ({ now, isCalm: false }))

    // 2. Do one thing: see where it is
    const [first, second] = moments.map(boatAt)

    // 3. Check: it has gone a little to the left
    expect(first!.x - second!.x).toBeGreaterThan(50)
    expect(first!.x - second!.x).toBeLessThan(100)
  })
})

describe('the lamplight in a puddle', () => {
  it('goes out while you or the tram are standing over it, and not otherwise', () => {
    // 1. Set up: a puddle in the road, with the tram at its stop further along
    const puddle = { x: 190, y: 226, width: 38, height: 10 }

    // 2. Do one thing: ask with nobody there, with you in it, and with the tram going by
    const covered = [isCovered(puddle, FAR_AWAY, 0), isCovered(puddle, { x: 12, y: 14 }, 0), isCovered(puddle, FAR_AWAY, -150)]

    // 3. Check: only the last two
    expect(covered).toEqual([false, true, true])
  })
})
