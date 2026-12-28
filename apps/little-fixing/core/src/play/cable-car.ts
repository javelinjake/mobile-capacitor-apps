import type { Save, Village } from '../rules/types'
import type { Line } from '../story/types'
import type { Outcome } from './outcome'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { createDice } from '../rules/dice'
import { afterwards, chatter, nobodyDriving } from '../story/villages/great-wobbling/cable-car'
import { cocoaWords } from '../story/villages/great-wobbling/cocoa'
import numbers from './cable-car.json'

/**
 * The cable car at Great Wobbling. It is a see-saw on a rope: the wind tips it, and you step to the high side to bring it
 * level. Level it goes quicker, and the cup of cocoa on the rail stays full, and that is all: it always gets there, whatever
 * you do, and you cannot fall out of it. A strap to hold does the levelling for you, and a good gear takes the jerk out of the middle.
 */

/** Where you are standing in it. */
export type Stood = -1 | 0 | 1

export interface Ride {
  way: 'up' | 'down'
  /** How far it has got, from 0 to 1. */
  along: number
  /** From -1, right down on the left, to 1, right down on the right. */
  tilt: number
  stood: Stood
  /** Seconds since it set off, and how much longer it is stuck half way. */
  since: number
  stuck: number
  /** Which way each gust tips it, one after the other. */
  gusts: readonly (-1 | 1)[]
  /** The strap is up, and so is somebody’s hand. */
  isSteady: boolean
  /** Of all the tipping there has been, in seconds: how good a ride it was. */
  tipped: number
}

/**
 * `seconds`: a level ride, what being tipped right over the whole way would add to that, a gust, and the stop half way.
 * `wind`: how far it can tip it with nobody doing anything about it, and with the strap to hold. `weight`: how much one
 * person on one side is worth against that. `swings`: how fast it goes over, in shares of the way a second. Tipped by less
 * than `nearlyLevel` counts as level, and by less than `halfTheCocoa`, the whole way together, leaves half a cup.
 */
const { seconds: TAKES, wind: WIND, windOnTheStrap: WIND_ON_THE_STRAP, weight: WEIGHT, swings: SWINGS, nearlyLevel: NEARLY_LEVEL, halfTheCocoa: HALF_THE_COCOA } = numbers
/** So few gusts that no ride runs out of them. */
const GUSTS = 8

export const hasStrap = (save: Pick<Save, 'fitted'>): boolean => save.fitted['cable-car-strap'] !== undefined
export const goesSmoothly = (save: Pick<Save, 'fitted'>): boolean => save.fitted['cable-car'] !== undefined

/** Morwenna drives whenever they would be standing beside it. The rest of the time there is a lever. */
export function isMorwennaDriving(village: Village, save: Save): boolean {
  const { dock } = rooms['great-wobbling'].spots
  const there = whereIs(village, save, 'Morwenna')
  return there?.room === 'great-wobbling' && there.at.x === dock!.at.x && there.at.y === dock!.at.y
}

/** The wind is a surprise, and the same one however often you look at it. Held, it rides as if the strap was up, with nothing to step to in time. */
export function setOff(save: Save, way: Ride['way'], isHeld = false): Ride {
  const dice = createDice(save, `cable-car-${way}-${save.minute}`)
  return {
    way,
    along: 0,
    tilt: 0,
    stood: 0,
    since: 0,
    stuck: goesSmoothly(save) ? 0 : TAKES.halfWay,
    gusts: Array.from({ length: GUSTS }, () => dice.pick([-1, 1] as const)),
    isSteady: isHeld || hasStrap(save),
    tipped: 0,
  }
}

/** A step to one side. There is room for three: the left, the middle and the right. */
export function shifted(ride: Ride, to: 'left' | 'right'): Ride {
  const stood = Math.max(-1, Math.min(1, ride.stood + (to === 'left' ? -1 : 1))) as Stood
  return stood === ride.stood ? ride : { ...ride, stood }
}

const towards = (from: number, to: number, by: number) => from < to ? Math.min(to, from + by) : Math.max(to, from - by)

/** A little further on. Over the bit where it sticks it swings, and goes nowhere. */
export function rode(ride: Ride, seconds: number): Ride {
  if (ride.along >= 1)
    return ride
  const { along, stuck, since, gusts, isSteady } = ride
  const wind = gusts[Math.floor(since / TAKES.gust) % gusts.length]! * (isSteady ? WIND_ON_THE_STRAP : WIND)
  // With a strap to hold there is no need to be anywhere, so standing on one side does nothing.
  const leaning = Math.max(-1, Math.min(1, wind + (isSteady ? 0 : ride.stood * WEIGHT)))
  const tilt = towards(ride.tilt, leaning, SWINGS * seconds)
  const isStuck = stuck > 0 && along >= 0.5
  return {
    ...ride,
    since: since + seconds,
    tilt,
    tipped: ride.tipped + Math.abs(tilt) * seconds,
    stuck: isStuck ? Math.max(0, stuck - seconds) : stuck,
    along: isStuck ? along : Math.min(1, along + seconds / (TAKES.level + TAKES.tippedRightOver * Math.abs(tilt))),
  }
}

/** It kept nearly level, taking the whole way together. */
export const wasLevel = ({ tipped, since }: Pick<Ride, 'tipped' | 'since'>): boolean => since > 0 && tipped / since < NEARLY_LEVEL

/** How much there still is in the cup on the rail. It goes a little at a time, so it can be seen going. */
export type CocoaLeft = 'full' | 'half' | 'drops'
export function cocoaLeft({ tipped, since }: Pick<Ride, 'tipped' | 'since'>): CocoaLeft {
  // By what a ride of the ordinary length would have come to, so a gust as you set off is only a gust.
  const share = tipped / Math.max(since, TAKES.level)
  return share < NEARLY_LEVEL ? 'full' : share < HALF_THE_COCOA ? 'half' : 'drops'
}

/** What became of it, as you get out. With a strap to hold there is nothing to say: of course it is full. */
export function cocoaSaid(save: Save, ride: Ride): string | null {
  return ride.isSteady ? null : createDice(save, `cocoa-${ride.way}-${save.minute}`).pick(cocoaWords[cocoaLeft(ride)])
}

/** Which side to step to, to bring it level: the high one. Nothing when it is as good as level already, or there is a strap. */
export function highSide({ tilt, isSteady }: Pick<Ride, 'tilt' | 'isSteady'>): 'left' | 'right' | null {
  if (isSteady || Math.abs(tilt) < NEARLY_LEVEL)
    return null
  return tilt < 0 ? 'right' : 'left'
}

function once(save: Save, said: { id: string, says: Line[] } | undefined): Outcome {
  return said ? { save: { ...save, seen: [...save.seen, said.id] }, says: said.says } : { save, says: [] }
}

/** You are getting on. Everything Morwenna says about it is said once, and after that it is mostly humming. */
export function gettingOn(village: Village, save: Save, way: Ride['way']): Outcome {
  const isNew = ({ id }: { id: string }) => !save.seen.includes(id)
  if (!isMorwennaDriving(village, save))
    return once(save, isNew(nobodyDriving) ? nobodyDriving : undefined)
  return once(save, chatter.find(line => isNew(line) && (line.way === undefined || line.way === way) && (!line.when || line.when(village, save))))
}

/** You are off it again. A level ride does not go unnoticed, by whoever was driving. */
export function gotOff(village: Village, save: Save, ride: Ride): Outcome {
  const isNews = !ride.isSteady && wasLevel(ride) && !save.seen.includes(afterwards.id) && isMorwennaDriving(village, save)
  return once(save, isNews ? afterwards : undefined)
}
