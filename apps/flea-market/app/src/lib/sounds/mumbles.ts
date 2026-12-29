import type { PersonId } from '@ld/flea-market-core'
import { clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/**
 * How the twelve of them talk: no words, only the sound of somebody mumbling, each at their own pitch and speed. Made from
 * a buzz with two bumps in it, which is roughly what a mouth does.
 */
interface Voice {
  /** How low they talk, in hertz. */
  pitch: number
  /** Syllables a second. */
  speed: number
  /** How much it goes up and down: 0 is Keith. */
  lilt: number
  /** Above 1 is a smaller head. */
  size: number
}

export const VOICES: Record<PersonId, Voice> = {
  osei: { pitch: 96, speed: 4.2, lilt: 0.16, size: 0.92 },
  pat: { pitch: 158, speed: 5.4, lilt: 0.1, size: 0.98 },
  jas: { pitch: 262, speed: 7, lilt: 0.42, size: 1.14 },
  keith: { pitch: 122, speed: 4.6, lilt: 0.03, size: 0.96 },
  vera: { pitch: 218, speed: 3.8, lilt: 0.3, size: 1.08 },
  lol: { pitch: 104, speed: 6.4, lilt: 0.2, size: 0.94 },
  gus: { pitch: 172, speed: 4.4, lilt: 0.12, size: 1.08 },
  dee: { pitch: 206, speed: 7.6, lilt: 0.14, size: 1.06 },
  lund: { pitch: 112, speed: 3.6, lilt: 0.34, size: 0.96 },
  twins: { pitch: 338, speed: 7.4, lilt: 0.36, size: 1.3 },
  mo: { pitch: 118, speed: 5.6, lilt: 0.28, size: 0.95 },
  blythe: { pitch: 232, speed: 4, lilt: 0.46, size: 1.08 },
}

/** Where the two bumps are for “ah”, “eh”, “ee”, “oh” and “oo”. */
const VOWELS = [[730, 1090], [530, 1840], [300, 2200], [560, 860], [330, 900]] as const
const HIGHEST = 3200
const SHORTEST = 3
const LONGEST = 9

/** How strongly a mouth shaped like this lets a pitch through. */
const through = (frequency: number, bump: number, width: number) => 1 / (1 + ((frequency - bump) / width) ** 2)

/** About a syllable for every two letters, so a short answer sounds short. */
export const syllablesIn = (words: string) => Math.max(SHORTEST, Math.min(LONGEST, Math.round(words.replace(/[^a-z]/gi, '').length / 3.4)))

/** Mumbles something as long as `words`. The same person saying the same thing always sounds the same. */
export function mumble(who: PersonId, words: string): Float32Array {
  const { pitch, speed, lilt, size } = VOICES[who]
  const noise = synthNoise([...words].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7))
  const count = syllablesIn(words)
  const isAsking = words.trim().endsWith('?')
  const each = SYNTH_SAMPLE_RATE / speed
  const samples = new Float32Array(Math.ceil(each * count + SYNTH_SAMPLE_RATE * 0.08))

  for (let syllable = 0; syllable < count; syllable++) {
    const [first, second] = VOWELS[Math.floor((noise() + 1) / 2 * VOWELS.length) % VOWELS.length]!
    const along = syllable / Math.max(1, count - 1)
    // It falls towards the end of a sentence, and goes up at the end of a question.
    const tune = 1 + lilt * (noise() * 0.6 + (isAsking && along > 0.8 ? 1 : 0.35 - along * 0.6))
    const from = Math.floor(syllable * each)
    const length = Math.floor(each * (0.72 + noise() * 0.12))
    const base = pitch * tune
    for (let harmonic = 1; harmonic * base < HIGHEST; harmonic++) {
      const frequency = harmonic * base
      const gain = (through(frequency, first * size, 110) + through(frequency, second * size, 150) * 0.55) / harmonic ** 0.35 * 0.17
      if (gain < 0.004)
        continue
      const step = Math.PI * 2 * frequency / SYNTH_SAMPLE_RATE
      for (let i = 0; i < length; i++) {
        const swell = Math.sin(Math.PI * i / length) ** 0.7
        samples[from + i]! += Math.sin(step * i) * gain * swell
      }
    }
  }
  return clipSamples(samples)
}
