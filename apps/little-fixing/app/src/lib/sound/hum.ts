import type { Mode } from './notes'
import { SYNTH_SAMPLE_RATE } from '@ld/game'
import { addCall, addWrapped } from './draw'
import { stepsTo, toHertz } from './notes'

/** A print running: three notes over and over, as the head goes there, back and across. */
const PLACES = [1, 5, 2] as const
const NOTE_SECONDS = 0.72
/** Each note starts before the last has gone, so it never stops for breath. */
const OVERLAP = 0.2
/** Drawn in C, and moved into the key of whatever tune is playing by turning it faster or slower. */
export const HUM_KEY = 60

/** The three notes, as piano keys, in C. Nearly done, each climbs one note of the scale. */
export function humNotes(mode: Mode, isNearlyDone: boolean): number[] {
  return PLACES.map(place => HUM_KEY + stepsTo(mode, place + (isNearlyDone ? 1 : 0)))
}

export function drawHum(mode: Mode, isNearlyDone: boolean): Float32Array {
  const samples = new Float32Array(Math.floor(PLACES.length * NOTE_SECONDS * SYNTH_SAMPLE_RATE))
  const seconds = NOTE_SECONDS + OVERLAP
  humNotes(mode, isNearlyDone).forEach((key, index) => {
    addWrapped(samples, index * NOTE_SECONDS, seconds, piece => addCall(piece, {
      at: 0,
      seconds,
      gain: 0.3,
      hertz: () => toHertz(key),
      overtones: [1, 0.4, 0.22, 0.12, 0.1],
      level: through => Math.min(1, through * 5, (1 - through) * 5) * (0.85 + 0.15 * Math.sin(2 * Math.PI * 14 * through)),
    }))
  })
  return samples
}

/** How much faster to turn it, so it is in tune with a tune in this key. Never more than half an octave either way. */
export function humRate(key: number): number {
  const steps = ((key - HUM_KEY + 6) % 12 + 12) % 12 - 6
  return 2 ** (steps / 12)
}
