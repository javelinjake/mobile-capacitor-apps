/**
 * The five instruments, each one oscillator and one volume: a set of overtones, and how a note starts, settles and
 * stops. The phone plays them from these numbers, and the tests add up the same numbers to measure them.
 */
export interface Instrument {
  /** How loud each multiple of the note is, the note itself first. */
  overtones: readonly number[]
  /** Seconds to reach full. */
  rises: number
  /** How quickly it then settles, in seconds: a third is left after this long. */
  settles: number
  /** What it settles to while the note is held, from 0 to 1. */
  holds: number
  /** How quickly it stops afterwards, in the same way. */
  stops: number
  /** How far the pitch trembles, in hundredths of a semitone. */
  trembles?: number
}

export type InstrumentId = 'square' | 'triangle' | 'pluck' | 'organ' | 'box'

export const INSTRUMENTS: Record<InstrumentId, Instrument> = {
  /** A soft square: the odd overtones, with the sharp ones turned well down. */
  square: { overtones: [1, 0, 0.26, 0, 0.1, 0, 0.04], rises: 0.02, settles: 0.25, holds: 0.6, stops: 0.05 },
  /** Nearly a flute. */
  triangle: { overtones: [1, 0.06, 0.11, 0, 0.04], rises: 0.035, settles: 0.5, holds: 0.75, stops: 0.09, trembles: 3 },
  /** A nylon string. It fades by itself, however long the note. */
  pluck: { overtones: [1, 0.55, 0.32, 0.16, 0.1, 0.05, 0.03], rises: 0.004, settles: 0.38, holds: 0, stops: 0.38 },
  /** Seaside pipes: the octaves and the fifth above, all at once, with a tremble. */
  organ: { overtones: [1, 0.55, 0.3, 0.34, 0, 0.12, 0, 0.12], rises: 0.018, settles: 0.2, holds: 0.88, stops: 0.05, trembles: 7 },
  /** A comb of little steel teeth. */
  box: { overtones: [1, 0.08, 0.04, 0.16, 0, 0, 0.06], rises: 0.002, settles: 0.5, holds: 0, stops: 0.5 },
}

/** How fast every trembling note trembles, in times a second. */
export const TREMBLE = 5.4

/** Quieter than this, a note is over. */
const SILENCE = 0.002

/** How long a note takes to reach full. A very short one gets most of the way up. */
export function riseOf(instrument: Instrument, seconds: number): number {
  return Math.min(instrument.rises, seconds * 0.6)
}

/** How loud a note is some seconds after it starts, from 0 to 1. The same curve the phone draws in `playNote`. */
export function levelAt(instrument: Instrument, seconds: number, since: number): number {
  const rise = riseOf(instrument, seconds)
  if (since < rise)
    return since / rise
  const { holds, settles, stops } = instrument
  const settled = (at: number) => holds + (1 - holds) * Math.exp(-(at - rise) / settles)
  return since < seconds ? settled(since) : settled(seconds) * Math.exp(-(since - seconds) / stops)
}

/** How long a note can be heard after it is let go. */
export function tailOf(instrument: Instrument, seconds: number): number {
  return Math.max(0, instrument.stops * Math.log(levelAt(instrument, seconds, seconds) / SILENCE))
}

const cached = new WeakMap<Instrument, readonly number[]>()

/** The overtones, turned down together so one note at full volume just reaches 1. It is what makes loudness add up. */
export function evenOvertones(instrument: Instrument): readonly number[] {
  const found = cached.get(instrument)
  if (found)
    return found
  const peak = Math.max(...drawWave(instrument.overtones, 512).map(Math.abs))
  const even = instrument.overtones.map(level => level / peak)
  cached.set(instrument, even)
  return even
}

/** One turn of a wave, from its overtones. */
export function drawWave(overtones: readonly number[], size: number): number[] {
  return Array.from({ length: size }, (_, index) =>
    overtones.reduce((sum, level, overtone) => sum + level * Math.sin(2 * Math.PI * (overtone + 1) * index / size), 0))
}
