import { addTone, synthNoise } from '@ld/game'
import { addLoopedHush, addWrapped } from './draw'

/** Rain, by what it lands on. Each is a loop: a hush with drops in it, and it is the drops that say what the roof is. */

type Layer = (samples: Float32Array) => void

export interface Drops {
  seed: number
  /** How many land near enough to hear, in the whole loop, and how long that is. */
  count: number
  over: number
  /** The notes they can make, in hertz: any between two, or one of a few that the thing they land on likes to ring at. */
  between?: readonly [number, number]
  rings?: readonly number[]
  seconds: number
  /** How quickly each is gone. */
  decay: number
  gain: readonly [least: number, more: number]
}

/** Drops at no particular time, each on its own part of the roof. */
export function drops({ seed, count, over, between: [low, high] = [0, 0], rings, seconds, decay, gain: [least, more] }: Drops): Layer {
  return (samples) => {
    const dice = synthNoise(seed)
    const chance = () => (dice() + 1) / 2
    for (let drop = 0; drop < count; drop++) {
      const [at, hertz, gain] = [chance() * over, rings ? rings[Math.floor(chance() * rings.length) % rings.length]! : low + (high - low) * chance(), least + more * chance() ** 3]
      addWrapped(samples, at, seconds, piece => addTone(piece, { at: 0, seconds, frequency: hertz, slideTo: hertz * 0.8, gain, decay }))
    }
  }
}

const turn = (through: number) => 2 * Math.PI * through

/** The hush under the drops, which comes and goes a little. */
function patter(seed: number, hertz: number, narrow: number, gain: number): Layer {
  return samples =>
    addLoopedHush(samples, { seed, narrow, gain, middle: () => hertz, level: through => 0.8 + 0.2 * Math.sin(turn(through)) })
}

export const ROOFS = ['tiles', 'slates', 'tin', 'glass'] as const
export type Roof = typeof ROOFS[number]

export const RAIN_ON: Record<`rain-${Roof}`, { seconds: number, layers: readonly Layer[] }> = {
  /** Thick clay with an attic under it: a long way up, and all soft. */
  'rain-tiles': {
    seconds: 6,
    layers: [patter(181, 520, 0.7, 0.16), drops({ seed: 182, count: 70, over: 6, between: [260, 560], seconds: 0.07, decay: 70, gain: [0.015, 0.05] })],
  },
  /** Thin and hard: fingernails on a table. */
  'rain-slates': {
    seconds: 5,
    layers: [patter(183, 1700, 0.8, 0.08), drops({ seed: 184, count: 90, over: 5, between: [1100, 2000], seconds: 0.03, decay: 170, gain: [0.015, 0.06] })],
  },
  /** Everybody’s favourite. The whole roof rings at a few notes of its own, and gets louder if you stop talking. */
  'rain-tin': {
    seconds: 7,
    layers: [patter(185, 840, 1.6, 0.13), drops({ seed: 186, count: 120, over: 7, rings: [410, 540, 610, 820, 1230], seconds: 0.16, decay: 34, gain: [0.012, 0.05] })],
  },
  /** High and close, with a tick to each one. */
  'rain-glass': {
    seconds: 6,
    layers: [patter(187, 3100, 0.7, 0.045), drops({ seed: 188, count: 80, over: 6, between: [2300, 3900], seconds: 0.03, decay: 150, gain: [0.012, 0.05] })],
  },
}
