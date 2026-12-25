import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/store'
import { flap } from '@/world/places/station-pigeons'
import { hasCome, isAbout, trainAt } from '@/world/places/station-train'
import { tramAlong } from '@/world/places/station-tram'

const start = newGame(1).save
const gear = { 'ticket-machine-gear': { day: 5, plastic: 'Nylon', pieces: 1 } } satisfies Save['fitted']
const noTickets: Save = { ...start, day: 5, minute: 600 }
/** Weeks later, when everybody has got used to it. */
const running: Save = { ...start, day: 20, fitted: gear, seen: ['first-train', 'tomasz-stays'] }
const moment = (save: Save, now: number, isCalm = false): Moment => ({ save, now, isCalm, lamps: 0, you: { x: 10, y: 9 } })

/** Watches the platform for some seconds, a tenth at a time, and says where the train was at the end. */
function watch(save: Save, from: number, seconds: number) {
  let train = trainAt(moment(save, from))
  for (let tenth = 1; tenth <= seconds * 10; tenth++)
    train = trainAt(moment(save, from + tenth / 10))
  return train
}

describe('the train at the old station', () => {
  it('is in at any minute from two until four, with its doors open, and at no other', () => {
    // 1. Set up: a village that has had trains for weeks
    const at = (minute: number) => trainAt(moment({ ...running, minute }, minute * 10))

    // 2. Do one thing: walk in at four times of day
    const seen = [13 * 60 + 59, 14 * 60, 15 * 60 + 59, 16 * 60].map(at)

    // 3. Check: there for two hours, and gone at four
    expect(seen.map(train => train?.isOpen ?? null)).toEqual([null, true, true, null])
  })

  it('has not been for twenty-two years until there are tickets for it', () => {
    // 1. Set up: half past two, and the ticket machine still broken
    const save = { ...noTickets, minute: 870 }

    // 2. Do one thing: look down the line
    const train = trainAt(moment(save, 50))

    // 3. Check: nothing, and the rust is still on the rails
    expect(train).toBeNull()
    expect(hasCome(moment(save, 50))).toBe(false)
  })

  it('comes in from the right as the gear goes in, whatever the time, and only opens its doors once it has stopped', () => {
    // 1. Set up: watching the empty line in the morning
    watch(noTickets, 100, 2)

    // 2. Do one thing: mend the ticket machine
    const mended = { ...noTickets, fitted: gear }
    const first = watch(mended, 102.1, 1)!
    const later = watch(mended, 103.2, 2)!
    const hadCome = hasCome(moment(mended, 105.2))
    const last = watch(mended, 105.3, 4)!

    // 3. Check: nearer and nearer with its doors shut, and nobody off it until it stands still
    expect(first.x).toBeGreaterThan(later.x)
    expect(later.x).toBeGreaterThan(last.x)
    expect([first.isOpen, later.isOpen, last.isOpen]).toEqual([false, false, true])
    expect(hadCome).toBe(false)
    expect(hasCome(moment(mended, 109.3))).toBe(true)
  })

  it('still comes when the gear goes in after the last one would have gone', () => {
    // 1. Set up: half past five, and nothing has come yet
    const save: Save = { ...noTickets, minute: 17 * 60 + 30 }
    watch(save, 150, 2)

    // 2. Do one thing: mend the ticket machine
    const train = watch({ ...save, fitted: gear }, 152.1, 7)

    // 3. Check: it is here to be met, late or not
    expect(train?.isOpen).toBe(true)
  })

  it('goes without its guard once he has waved it off', () => {
    // 1. Set up: the first train, standing there in the morning and met
    const met: Save = { ...noTickets, fitted: gear, seen: ['first-train'] }
    const standing = watch(met, 200, 2)!

    // 2. Do one thing: let Tomasz have his moment
    const waved: Save = { ...met, seen: ['first-train', 'tomasz-stays'] }
    const going = watch(waved, 202.1, 3)!
    const gone = watch(waved, 205.2, 4)

    // 3. Check: it was there, it is on its way with its doors shut, and then it isn't there
    expect(standing.isOpen).toBe(true)
    expect(going.isOpen).toBe(false)
    expect(going.x).toBeGreaterThan(standing.x)
    expect(gone).toBeNull()
  })

  it('is simply there, with nothing moving, when things should be calm', () => {
    // 1. Set up: an empty line, with reduced motion on
    trainAt(moment(noTickets, 300, true))

    // 2. Do one thing: mend the ticket machine
    const train = trainAt(moment({ ...noTickets, fitted: gear }, 300.1, true))

    // 3. Check: it is standing with its doors open already
    expect(train?.isOpen).toBe(true)
  })
})

describe('visitors at the old station', () => {
  const coupling = { 'model-train-coupling': { day: 4, plastic: 'PLA', pieces: 1 } } satisfies Save['fitted']

  it('get off after the train has stopped, and are back on it before it goes', () => {
    // 1. Set up: trains for weeks, and the model railway mended
    const save = { ...running, fitted: { ...gear, ...coupling } }

    // 2. Do one thing: look for one at the glass through the afternoon
    const seen = [14 * 60, 14 * 60 + 10, 15 * 60 + 49, 15 * 60 + 50].map(minute => isAbout('visitor-2', { ...save, minute }))

    // 3. Check: not as it pulls in, and gone before it pulls out
    expect(seen).toEqual([false, true, true, false])
  })

  it('are never here before Ines, who is the first in twenty-two years', () => {
    // 1. Set up: the model railway was mended first, and it is the middle of the afternoon
    const save = { ...noTickets, minute: 870, fitted: coupling }

    // 2. Do one thing: mend the ticket machine, so the first train comes
    const mended = { ...save, fitted: { ...coupling, ...gear } }

    // 3. Check: a train, and nobody else at the glass
    expect(isAbout('train', mended)).toBe(true)
    expect(isAbout('visitor-2', mended)).toBe(false)
  })
})

describe('the tram at the end of its line', () => {
  it('waits, goes off to the left, and comes back to the same spot', () => {
    // 1. Set up: a whole lap, half a second at a time
    const lap = Array.from({ length: 78 }, (_, half) => tramAlong(half / 2))

    // 2. Do one thing: follow it
    const furthest = Math.min(...lap)

    // 3. Check: still for the first twelve seconds, then right out of the picture, never past the end of its rails, and home again
    expect(lap.slice(0, 25).every(along => along === 0)).toBe(true)
    expect(furthest).toBeLessThan(-200)
    expect(Math.max(...lap)).toBe(0)
    expect(tramAlong(39)).toBe(0)
  })
})

describe('a pigeon', () => {
  it('is up and away by the time you reach it, and does not come back while you are near', () => {
    // 1. Set up: one on the ground
    const onTheGround = { isAway: false, up: 0 }

    // 2. Do one thing: walk up to it, then stop three tiles off, then leave
    const near = flap(1, onTheGround, 1)
    const stopped = flap(3, near, 1)
    const left = flap(8, stopped, 1)

    // 3. Check: up, still up, and down again
    expect([near.up, stopped.up, left.up]).toEqual([1, 1, 0])
  })

  it('takes no notice of you from three tiles away', () => {
    // 1. Set up: one on the ground
    const onTheGround = { isAway: false, up: 0 }

    // 2. Do one thing: stand and look at it
    const after = flap(3, onTheGround, 1)

    // 3. Check: it has not moved
    expect(after).toEqual(onTheGround)
  })
})
