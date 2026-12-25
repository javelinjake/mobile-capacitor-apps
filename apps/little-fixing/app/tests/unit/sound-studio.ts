import type { Instrument } from '@/lib/sound/instruments'
import type { Tune } from '@/lib/sound/notes'
import type { LoopName } from '@/lib/sound/places'
import { SYNTH_SAMPLE_RATE } from '@ld/game'
import { drawWave, evenOvertones, levelAt, tailOf } from '@/lib/sound/instruments'
import { barsOf, secondsOf, toHertz } from '@/lib/sound/notes'
import { emptyLoop, LOOPS } from '@/lib/sound/places'
import { withSwell } from '@/lib/sound/tune-player'

/**
 * A recording studio with no speakers: it adds up the same waves and the same volumes the phone is given, so a test can
 * measure a tune nobody has played.
 */
export const RATE = SYNTH_SAMPLE_RATE
const TABLE = 1024
/** Loudness is worked out this often, in samples, and drawn straight in between. */
const STRETCH = 16
const tables = new Map<Instrument, number[]>()

export interface StudioNote {
  hertz: number
  slidesTo?: number
  at: number
  seconds: number
  gain: number
}

export function record(samples: Float32Array, instrument: Instrument, { hertz, slidesTo = hertz, at, seconds, gain }: StudioNote) {
  const table = tables.get(instrument) ?? drawWave(evenOvertones(instrument), TABLE)
  tables.set(instrument, table)
  const from = Math.round(at * RATE)
  const count = Math.floor((seconds + tailOf(instrument, seconds)) * RATE)
  let [turns, level, slope] = [0, 0, 0]
  for (let index = 0; index < count && from + index < samples.length; index++) {
    const since = index / RATE
    if (index % STRETCH === 0) {
      level = levelAt(instrument, seconds, since)
      slope = (levelAt(instrument, seconds, since + STRETCH / RATE) - level) / STRETCH
    }
    samples[from + index]! += table[Math.floor(turns * TABLE) % TABLE]! * gain * (level + slope * (index % STRETCH))
    turns += (hertz + (slidesTo - hertz) * Math.min(1, since / seconds)) / RATE
  }
}

/** A whole tune, with room at the end for the last note to die away. */
export function recordTune(tune: Tune, missing: readonly number[] = []): Float32Array {
  const samples = new Float32Array(Math.ceil((secondsOf(tune) + 3) * RATE))
  let start = 0
  for (const bar of barsOf(tune)) {
    for (const note of bar.notes) {
      if (!missing.includes(note.key))
        record(samples, withSwell(note.instrument, note.swells), { hertz: toHertz(note.key), at: start + note.at, seconds: note.seconds, gain: note.gain })
    }
    start += bar.seconds
  }
  return samples
}

/** A place's loop, with every layer drawn. */
export function recordLoop(name: LoopName): Float32Array {
  const samples = emptyLoop(name)
  for (const layer of LOOPS[name].layers)
    layer(samples)
  return samples
}

export function peakOf(samples: Float32Array): number {
  let peak = 0
  for (const sample of samples)
    peak = Math.max(peak, Math.abs(sample))
  return peak
}

/** The loudest twentieth of a second, which is nearer to how loud something seems than its highest point. */
export function loudestOf(samples: Float32Array): number {
  const size = Math.floor(0.05 * RATE)
  let loudest = 0
  for (let from = 0; from + size <= samples.length; from += size >> 1) {
    let sum = 0
    for (let index = from; index < from + size; index++)
      sum += samples[index]! ** 2
    loudest = Math.max(loudest, Math.sqrt(sum / size))
  }
  return loudest
}

/** How many decibels one level is above another. */
export function decibels(level: number, against: number): number {
  return 20 * Math.log10(level / against)
}
