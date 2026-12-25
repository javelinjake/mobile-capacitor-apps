import type { Moment, Sprite } from './types'
import { paintPigeon } from '../art/station/pigeons'

/** Pigeons. They get out of your way at the last moment, and come back once you have stopped looking. */

/** How near you can get, and how far you have to go before they trust you again, in tiles. */
const SHY = 1.8
const FORGIVES = 7
/** Seconds to get up under the roof. */
const TAKES = 0.8

interface Pigeon {
  x: number
  feet: number
  /** Which way it goes, as well as up. */
  way: 'left' | 'right'
}

const PIGEONS: Pigeon[] = [
  { x: 82, feet: 196, way: 'left' },
  { x: 62, feet: 208, way: 'left' },
  { x: 90, feet: 214, way: 'right' },
  { x: 372, feet: 170, way: 'left' },
  { x: 458, feet: 142, way: 'right' },
]

/** How far off the ground it has got, from 0 to 1: a bit more each frame while you are near, and a bit less once you are not. */
export function flap(far: number, { isAway, up }: { isAway: boolean, up: number }, seconds: number): { isAway: boolean, up: number } {
  const flies = far <= SHY || (isAway && far < FORGIVES)
  const step = seconds / TAKES
  return { isAway: flies, up: Math.max(0, Math.min(1, up + (flies ? step : -step))) }
}

function pigeon({ x, feet, way }: Pigeon, index: number): Sprite {
  let flight = { isAway: false, up: 0 }
  let last = 0
  const farFrom = ({ you }: Moment) => Math.hypot(you.x + 0.5 - (x + 6) / 16, you.y + 0.5 - (feet - 4) / 16)
  return {
    name: `pigeon-${index}`,
    sheet: 'pigeon',
    x,
    feet,
    looks: paintPigeon,
    now: (moment) => {
      const { now, isCalm } = moment
      const seconds = now - last
      last = now
      // Walked in, or things should be calm: it is on the ground or it isn't.
      if (isCalm || seconds < 0 || seconds > 1)
        flight = farFrom(moment) <= SHY ? { isAway: true, up: 1 } : { isAway: false, up: 0 }
      else
        flight = flap(farFrom(moment), flight, seconds)
      if (flight.up === 1)
        return null
      if (flight.up > 0)
        return `${Math.floor(now / 0.07) % 2 === 0 ? 'up' : 'down'}/${flight.isAway === (way === 'left') ? 'left' : 'right'}`
      const turn = isCalm ? 0 : Math.floor(now / 0.3 + index * 5) % 14
      return `${[3, 5, 6].includes(turn) ? 'pecks' : 'stands'}/${turn < 9 ? way : way === 'left' ? 'right' : 'left'}`
    },
    at: () => ({ x: Math.round((way === 'left' ? -1 : 1) * flight.up * 54), y: Math.round(-(flight.up ** 0.8) * 120) }),
  }
}

export const pigeons: Sprite[] = PIGEONS.map(pigeon)
