import type { AreaId, RoomId } from '@ld/little-fixing-core'
import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'
import { addCall, addLoopedHush, addLoopedTone, addWrapped, swell, wave } from './draw'
import { villageRoomSounds, villageSounds } from './villages'

/** What a place sounds like when nobody is doing anything in it. Each is a loop with no join, drawn when you first go in. */
export type LoopName = 'sea' | 'planks' | 'rain' | 'wind' | 'bees' | 'machines' | 'kettle' | 'room' | 'brook' | 'clockwork'

type Layer = (samples: Float32Array) => void

interface Loop {
  seconds: number
  /** Drawn one on top of another, one at a time, so an old phone never stops for long. */
  layers: readonly Layer[]
}

const turn = (through: number) => 2 * Math.PI * through

/** Two waves, the second bigger. */
const [FIRST, SECOND] = [wave(0.24, 0.13), wave(0.7, 0.17)]

function gust(through: number): number {
  return 0.5 + 0.28 * Math.sin(turn(through)) + 0.22 * Math.sin(turn(through * 3) + 1)
}

/** Drops at no particular time, each on its own part of the glass. */
function drops(samples: Float32Array) {
  const dice = synthNoise(122)
  const chance = () => (dice() + 1) / 2
  for (let drop = 0; drop < 60; drop++) {
    const [at, hertz, gain] = [chance() * 6, 1500 + 1900 * chance(), 0.012 + 0.05 * chance() ** 3]
    addWrapped(samples, at, 0.04, piece => addTone(piece, { at: 0, seconds: 0.04, frequency: hertz, slideTo: hertz * 0.8, gain, decay: 130 }))
  }
}

/** Water slapping the legs of the pier: when, how high and how loud. */
const SLAPS = [[0.6, 330, 0.12], [1.05, 410, 0.07], [2.9, 300, 0.11], [4.4, 360, 0.12], [4.7, 470, 0.06], [6.6, 320, 0.1]] as const

const slaps: Layer = (samples) => {
  for (const [at, hertz, gain] of SLAPS)
    addWrapped(samples, at, 0.3, piece => addTone(piece, { at: 0, seconds: 0.3, frequency: hertz, slideTo: hertz * 1.5, gain, decay: 16 }))
}

/** Two to a second, all the way round. */
const ticks: Layer = (samples) => {
  for (let tick = 0; tick < 8; tick++) {
    const hertz = tick % 2 === 0 ? 980 : 720
    addWrapped(samples, 0.1 + tick * 0.5, 0.09, piece => addTone(piece, { at: 0, seconds: 0.09, frequency: hertz, slideTo: hertz * 0.7, gain: 0.1, decay: 70 }))
    addWrapped(samples, 0.1 + tick * 0.5, 0.14, piece => addTone(piece, { at: 0, seconds: 0.14, frequency: hertz / 4, gain: 0.09, decay: 45 }))
  }
}

/** One bee, which comes near once a loop. */
function bee(hertz: number, index: number): Layer {
  const near = wave((index * 0.37 + 0.1) % 1, 0.12)
  return samples => addLoopedTone(samples, { hertz, gain: 0.045, overtones: [0.6, 1, 0.7, 0.5, 0.25], wanders: { by: 5 + index, times: 2 + index % 3 }, level: through => 0.3 + 0.9 * near(through) })
}

const hush = (options: Parameters<typeof addLoopedHush>[1]): Layer => samples => addLoopedHush(samples, options)
const tone = (options: Parameters<typeof addLoopedTone>[1]): Layer => samples => addLoopedTone(samples, options)

export const LOOPS: Record<LoopName, Loop> = {
  /** The waves, and the hiss as each runs back down the stones. */
  sea: {
    seconds: 11,
    layers: [
      hush({ seed: 101, narrow: 0.6, gain: 0.3, middle: through => 330 + 120 * SECOND(through), level: through => 0.25 + 0.45 * FIRST(through) + 0.75 * SECOND(through) }),
      hush({ seed: 102, narrow: 0.6, gain: 0.075, middle: () => 2100, level: through => 0.06 + 0.5 * FIRST(through - 0.04) + 0.8 * SECOND(through - 0.05) }),
    ],
  },
  /** Under the pier. */
  planks: {
    seconds: 7,
    layers: [
      hush({ seed: 111, narrow: 1.6, gain: 0.5, middle: through => 330 + 80 * Math.sin(turn(through * 3)), level: through => 0.45 + 0.3 * Math.sin(turn(through * 2)) }),
      slaps,
    ],
  },
  /** A soft roof of rain, and the drops that land near you. */
  rain: {
    seconds: 6,
    layers: [
      hush({ seed: 121, narrow: 0.6, gain: 0.065, middle: () => 2500, level: through => 0.8 + 0.2 * Math.sin(turn(through)) }),
      drops,
    ],
  },
  /** Wind round a corner: nearly a note, and never the same one for long. */
  wind: {
    seconds: 13,
    layers: [
      hush({ seed: 131, narrow: 4.5, gain: 0.8, middle: through => 340 + 260 * gust(through), level: through => 0.15 + 0.85 * gust(through) }),
      hush({ seed: 132, narrow: 0.6, gain: 0.2, middle: () => 420, level: () => 1 }),
    ],
  },
  /** Five bees near you, and forty thousand not. */
  bees: {
    seconds: 8,
    layers: [
      ...[196, 208, 219, 233, 251].map(bee),
      hush({ seed: 141, narrow: 3, gain: 0.12, middle: () => 440, level: () => 1 }),
    ],
  },
  /** The works, still turning over after all this time. Every part of it goes round a whole number of times. */
  machines: {
    seconds: 4,
    layers: [
      tone({ hertz: 82.5, gain: 0.12, overtones: [0.7, 1, 0.5, 0.6, 0.2, 0.2], level: through => 0.8 + 0.2 * Math.sin(turn(through * 6)) }),
      tone({ hertz: 164.5, gain: 0.05, overtones: [1, 0.6, 0.3] }),
      hush({ seed: 151, narrow: 1.2, gain: 0.14, middle: () => 620, level: through => 0.5 + 0.5 * swell(through * 4 % 1) }),
    ],
  },
  /** Always just about to boil. */
  kettle: {
    seconds: 9,
    layers: [
      hush({ seed: 161, narrow: 1.8, gain: 0.32, middle: through => 1250 + 350 * Math.sin(turn(through)), level: through => 0.5 + 0.35 * Math.sin(turn(through) - 0.6) }),
      hush({ seed: 162, narrow: 2.5, gain: 0.35, middle: () => 380, level: through => 0.4 + 0.4 * swell(through * 31 % 1) }),
    ],
  },
  /** Water over stones, and it never says the same thing twice in eight seconds. */
  brook: {
    seconds: 8,
    layers: [
      hush({ seed: 181, narrow: 1.4, gain: 0.16, middle: through => 1100 + 260 * Math.sin(turn(through * 3)), level: through => 0.7 + 0.3 * Math.sin(turn(through * 5)) }),
      hush({ seed: 182, narrow: 4, gain: 0.12, middle: through => 620 + 180 * Math.sin(turn(through * 7) + 2), level: through => 0.5 + 0.5 * Math.sin(turn(through * 2)) }),
      hush({ seed: 183, narrow: 0.7, gain: 0.05, middle: () => 2300, level: () => 1 }),
    ],
  },
  /** A tick and a tock a second, from something the size of a wardrobe. The tock is the lower. */
  clockwork: {
    seconds: 4,
    layers: [
      ticks,
      tone({ hertz: 61, gain: 0.05, overtones: [0.6, 1, 0.6, 0.3], level: through => 0.7 + 0.3 * swell(through * 8 % 1) }),
    ],
  },
  /** A quiet indoors, so a room is not simply nothing. */
  room: {
    seconds: 5,
    layers: [
      hush({ seed: 171, narrow: 0.7, gain: 0.3, middle: () => 260, level: () => 1 }),
      tone({ hertz: 98, gain: 0.03, overtones: [0.6, 1, 0.2, 0.3] }),
    ],
  },
}

export function emptyLoop(name: LoopName): Float32Array {
  return new Float32Array(Math.floor(LOOPS[name].seconds * SYNTH_SAMPLE_RATE))
}

/** How many different gulls there are. */
export const GULLS = 3

/** A gull some way off, saying one thing several times and losing interest. */
export function drawGull(which: number): Float32Array {
  const samples = new Float32Array(Math.floor(2.6 * SYNTH_SAMPLE_RATE))
  const calls = [4, 2, 5][which]!
  const pitch = [1, 0.86, 1.1][which]!
  let at = 0
  for (let call = 0; call < calls; call++) {
    const seconds = (call === 0 ? 0.52 : 0.34) * (which === 1 ? 1.4 : 1)
    const top = pitch * (1220 - call * 45)
    addCall(samples, {
      at,
      seconds,
      gain: 0.11 * 0.84 ** call,
      hertz: through => top * (0.74 + 0.26 * Math.sin(Math.PI * Math.min(1, 0.12 + through * 1.15)) - 0.1 * through),
      overtones: [0.7, 0.55, 0.3, 0.1],
    })
    at += seconds * 1.12
  }
  return clipSamples(samples)
}

export interface PlaceSound {
  /** Each loop, and how loud. */
  loops: Partial<Record<LoopName, number>>
  /** How loud a gull is, where there are any. */
  gulls?: number
}

/** Outside in each of the nine and each village, and in any room with nothing of its own below. */
const AREAS: Record<AreaId, PlaceSound> = {
  home: { loops: { sea: 0.3 }, gulls: 0.35 },
  street: { loops: { sea: 0.2, wind: 0.12 }, gulls: 0.4 },
  harbour: { loops: { sea: 0.8 }, gulls: 0.9 },
  allotments: { loops: { bees: 0.7, wind: 0.15 } },
  station: { loops: { rain: 0.7, room: 0.4 } },
  pier: { loops: { sea: 0.55, planks: 0.8 }, gulls: 0.7 },
  works: { loops: { machines: 0.7, room: 0.5 } },
  observatory: { loops: { wind: 0.55 } },
  lighthouse: { loops: { wind: 0.5, sea: 0.45 } },
  ...villageSounds,
}

const ROOMS: Partial<Record<RoomId, PlaceSound>> = {
  // Your own place: the sea is out of the window.
  'bedroom': { loops: { room: 0.5, sea: 0.22 } },
  'bathroom': { loops: { room: 0.6 } },
  'kitchen': { loops: { kettle: 0.5, room: 0.5, sea: 0.1 } },
  'garage': { loops: { room: 0.8 } },

  'post-office': { loops: { room: 0.7 } },
  'cafe': { loops: { kettle: 0.8, room: 0.5 } },
  'cottage': { loops: { room: 0.5, kettle: 0.25 } },
  'flats': { loops: { room: 0.7 } },
  'shop': { loops: { room: 0.8 } },

  'chandlery': { loops: { room: 0.6, sea: 0.25 } },
  'tram': { loops: { machines: 0.45 } },
  'railcar': { loops: { machines: 0.6 } },
  'arcade': { loops: { room: 0.6, planks: 0.35 } },
  'dome': { loops: { room: 0.4, wind: 0.25 } },
  'lens-room': { loops: { wind: 0.7, sea: 0.2 } },
  ...villageRoomSounds,
}

export function soundOf(room: RoomId, area: AreaId): PlaceSound {
  return ROOMS[room] ?? AREAS[area]
}
