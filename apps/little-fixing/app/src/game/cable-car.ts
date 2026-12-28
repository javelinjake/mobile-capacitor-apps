import type { Line, Ride, Tile, Village } from '@ld/little-fixing-core'
import type { Doors } from './doors'
import type { Now } from './now'
import type { Talk } from './talk'
import type { Thumbs } from './thumbs'
import type { Walker } from './walker'
import { cocoaLeft, cocoaSaid, doorOn, gettingOn, gotOff, highSide, isMorwennaDriving, rode, rooms, setOff, shifted } from '@ld/little-fixing-core'

interface Around {
  village: Village
  now: Now
  walker: Walker
  doors: Doors
  talk: Talk
  thumbs: Thumbs
  say: (says: Line[], then?: (() => void) | null) => void
  look: () => void
  playDue: () => boolean
  isCalm: () => boolean
  hasSteadyHands: () => boolean
}

/** Seconds to get in or out, and from one step to the next with a direction held down. */
const ABOARD = 0.4
const STEPS = 0.24
/** Seconds after getting out before you can be back in. The car is in the same place on the screen at both ends, and so is a hurried thumb. */
const A_MOMENT = 0.8
/** Seconds that what became of the cocoa stays on the line at the bottom, once you are out. */
const COCOA = 5
/** How much of the way across the car you go in a second. */
const SIDLES = 6
/** How many tiles further to the right it is by the top. */
export const CLIMBS = 74 / 16

const LEFT = { full: 'full', half: 'half a cup', drops: 'hardly any' } as const

/** You, in the cable car, or on your way in or out of it. */
export interface Trip {
  ride: Ride
  /** How far in you are, from the deck, 0, to the middle of the floor, 1. */
  aboard: number
  /** Where your feet have got to, on their way to where you are standing. From -1 to 1. */
  across: number
  /** Morwenna is driving. Otherwise it was a lever. */
  isDriven: boolean
}

/**
 * The cable car at Great Wobbling. The rules say how it swings, and this is getting in, stepping from side to side, and
 * getting out. It is always seen from the platform: going up ends at the top of the picture, and coming down begins there.
 *
 * The hours do not pass while you are in it. Going up, you count as being on the platform until you are at the top, and
 * coming down you are there from the start, so a game put away half way is never one with nobody in it.
 */
export function createCableCar({ village, now, walker, doors, talk, thumbs, say, look, playDue, isCalm, hasSteadyHands }: Around) {
  let trip: Trip | null = null
  let stage: 'saying' | 'in' | 'riding' | 'out' = 'saying'
  let sinceStep = STEPS
  /** Up is the way in at both ends. Somebody still holding it as they get off is not asking to go straight back. */
  let isStillHolding = false
  let sinceOff = A_MOMENT
  /** What became of the cocoa, the last time. */
  let cocoa: string | null = null

  /** What is said, if anything, and then whatever comes next. */
  function hear(outcome: ReturnType<typeof gettingOn>, then: () => void) {
    now.save = outcome.save
    say(outcome.says, then)
  }

  /** You are out of it, at one end or the other. */
  function getOff(goes: () => void) {
    trip = null
    isStillHolding = true
    sinceOff = 0
    goes()
  }

  function over() {
    look()
    playDue()
  }

  function step(to: 'left' | 'right') {
    if (!trip || stage !== 'riding')
      return
    trip.ride = shifted(trip.ride, to)
    walker.face(to)
    sinceStep = 0
  }

  /** With Steady lights there is no swinging about: Morwenna has a word, it goes dark, and you are there. */
  function goQuietly(way: Ride['way'], to: Parameters<Doors['enter']>[0]) {
    hear(gettingOn(village, now.save, way), () => doors.fadeThrough(() => getOff(() => doors.enter(to))))
  }

  return {
    get trip(): Readonly<Trip> | null { return trip },
    get isOn() { return trip !== null },
    get noise() { return trip && stage === 'riding' ? 'cable-car' as const : null },

    /** You have walked into this tile. True when it was the cable car. */
    getsIn(tile: Tile): boolean {
      const door = doorOn(now.room, now.save, tile)
      if (!door?.rides)
        return false
      if (isStillHolding || sinceOff < A_MOMENT)
        return true
      const way = door.rides
      if (isCalm()) {
        goQuietly(way, door.to)
        return true
      }
      const ready = (aboard: number): Trip => ({ ride: setOff(now.save, way, hasSteadyHands()), aboard, across: 0, isDriven: isMorwennaDriving(village, now.save) })
      stage = 'saying'
      if (way === 'up') {
        trip = ready(0)
        hear(gettingOn(village, now.save, way), () => void (stage = 'in'))
        return true
      }
      doors.fadeThrough(() => {
        trip = ready(1)
        doors.enter(door.to)
        hear(gettingOn(village, now.save, way), () => void (stage = 'riding'))
      })
      return true
    },

    /** A tap to one side of the car is a step to that side. */
    tapped({ x }: Tile) {
      if (!trip)
        return
      const { way, along } = trip.ride
      const middle = rooms['great-wobbling'].entrances['off-the-cable-car']!.at.x + 1 + CLIMBS * (way === 'up' ? along : 1 - along)
      step(x + 0.5 < middle ? 'left' : 'right')
    },

    /** What to do about it, on the line at the bottom, for as long as there is anything to do. Then what came of it. */
    get goal(): string | null { return trip ? trip.ride.isSteady ? null : 'Step to the high side' : sinceOff < COCOA ? cocoa : null },

    /** For somebody who cannot see which way it has tipped. */
    get words(): string | null {
      if (!trip)
        return sinceOff < COCOA && cocoa ? `${cocoa}.` : null
      const high = highSide(trip.ride)
      const where = `You’re in the cable car, going ${trip.ride.way}.`
      const cup = trip.ride.isSteady ? '' : ` The cocoa on the rail: ${LEFT[cocoaLeft(trip.ride)]}.`
      return high ? `${where} It’s tipped. The high side’s on your ${high}.${cup}` : `${where}${cup}`
    },

    advance(seconds: number) {
      if (thumbs.now() !== 'up')
        isStillHolding = false
      sinceOff += seconds
      if (!trip || talk.isOn)
        return
      if (stage === 'in') {
        trip.aboard = Math.min(1, trip.aboard + seconds / ABOARD)
        if (trip.aboard === 1) {
          walker.face('down')
          stage = 'riding'
        }
        return
      }
      if (stage === 'out') {
        trip.aboard = Math.max(0, trip.aboard - seconds / ABOARD)
        if (trip.aboard === 0)
          getOff(over)
        return
      }
      if (stage !== 'riding')
        return
      sinceStep += seconds
      const steering = sinceStep >= STEPS ? thumbs.next() : null
      if (steering === 'left' || steering === 'right')
        step(steering)
      const { stood } = trip.ride
      trip.across = trip.across < stood ? Math.min(stood, trip.across + seconds * SIDLES) : Math.max(stood, trip.across - seconds * SIDLES)
      trip.ride = rode(trip.ride, seconds)
      if (trip.ride.along < 1)
        return
      stage = 'saying'
      const { ride } = trip
      cocoa = cocoaSaid(now.save, ride)
      hear(gotOff(village, now.save, ride), () => {
        if (ride.way === 'down') {
          walker.face('down')
          stage = 'out'
          return
        }
        doors.fadeThrough(() => getOff(() => doors.enter({ room: 'top-station', entrance: 'off-the-cable-car' })))
      })
    },
  }
}

export type CableCar = ReturnType<typeof createCableCar>
