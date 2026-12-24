import type { RegularId } from '@ld/any-other-business-core'

/** One noise in a bird’s voice: a note that slides, rough or clear. */
export interface Call {
  /** Seconds from the start. */
  at: number
  seconds: number
  /** The pitch it starts and ends on. */
  from: number
  to: number
  gain: number
  /** Adds a buzz an octave and a bit up, as in a quack. 0 is a whistle. */
  rasp?: number
  /** Breath under the note, for a coo or a tut. */
  breath?: number
}

/**
 * How each regular clears their throat, in about half a second. None of them says a word, and no two sound the same.
 * The birds are real enough; the attitude is guesswork.
 */
export const VOICES: Record<RegularId, readonly Call[]> = {
  // Two flat quacks. He isn’t asking.
  gerald: [
    { at: 0, seconds: 0.16, from: 330, to: 250, gain: 0.3, rasp: 0.9 },
    { at: 0.21, seconds: 0.2, from: 300, to: 215, gain: 0.32, rasp: 0.9 },
  ],
  // One long, dry caw.
  rook: [
    { at: 0, seconds: 0.36, from: 270, to: 205, gain: 0.26, rasp: 1.1, breath: 0.5 },
  ],
  // A honk that carries across a green.
  brenda: [
    { at: 0, seconds: 0.12, from: 390, to: 520, gain: 0.32, rasp: 0.8 },
    { at: 0.12, seconds: 0.26, from: 520, to: 430, gain: 0.32, rasp: 0.8 },
  ],
  // Three laughs, falling, over the top of you.
  kev: [
    { at: 0, seconds: 0.13, from: 760, to: 980, gain: 0.26, rasp: 0.4 },
    { at: 0.16, seconds: 0.13, from: 720, to: 930, gain: 0.24, rasp: 0.4 },
    { at: 0.32, seconds: 0.18, from: 650, to: 520, gain: 0.22, rasp: 0.4 },
  ],
  // A quick rattle, like counting coins.
  sandra: [0, 0.055, 0.11, 0.165, 0.22, 0.275].map(at => ({ at, seconds: 0.045, from: 1250, to: 900, gain: 0.26, rasp: 0.7 })),
  // A coo with a sigh in it.
  nigel: [
    { at: 0, seconds: 0.15, from: 300, to: 340, gain: 0.3, breath: 0.35 },
    { at: 0.18, seconds: 0.3, from: 350, to: 270, gain: 0.32, breath: 0.35 },
  ],
  // Hoo. Hoo-hoo.
  anand: [
    { at: 0, seconds: 0.22, from: 260, to: 250, gain: 0.34 },
    { at: 0.3, seconds: 0.1, from: 275, to: 265, gain: 0.3 },
    { at: 0.43, seconds: 0.22, from: 260, to: 235, gain: 0.32 },
  ],
  // Five sharp tuts. Very small bird, very loud.
  dot: [0, 0.08, 0.16, 0.24, 0.32].map(at => ({ at, seconds: 0.05, from: 2100, to: 1700, gain: 0.24, breath: 0.5 })),
  // A slow croak. He’ll be a while.
  pike: [
    { at: 0, seconds: 0.5, from: 165, to: 140, gain: 0.3, rasp: 1.2 },
  ],
  // A scream, from somewhere above you socially.
  featherstone: [
    { at: 0, seconds: 0.2, from: 680, to: 1050, gain: 0.24, rasp: 0.5 },
    { at: 0.2, seconds: 0.34, from: 1050, to: 640, gain: 0.24, rasp: 0.5 },
  ],
  // Cluck, cluck, news.
  maureen: [
    { at: 0, seconds: 0.07, from: 480, to: 420, gain: 0.3, rasp: 0.5 },
    { at: 0.12, seconds: 0.07, from: 480, to: 420, gain: 0.3, rasp: 0.5 },
    { at: 0.25, seconds: 0.2, from: 560, to: 780, gain: 0.3, rasp: 0.5 },
  ],
  // Four clean notes, on time.
  olive: [
    { at: 0, seconds: 0.09, from: 1600, to: 1750, gain: 0.22 },
    { at: 0.11, seconds: 0.09, from: 1900, to: 2050, gain: 0.22 },
    { at: 0.22, seconds: 0.09, from: 1750, to: 1900, gain: 0.22 },
    { at: 0.33, seconds: 0.14, from: 2300, to: 2350, gain: 0.2 },
  ],
  // Soft, round and slightly sorry.
  dove: [
    { at: 0, seconds: 0.2, from: 420, to: 520, gain: 0.26, breath: 0.2 },
    { at: 0.22, seconds: 0.36, from: 470, to: 390, gain: 0.28, breath: 0.2 },
  ],
  // The first half of cock-a-doodle-doo. Somebody’s asked him to stop.
  clive: [
    { at: 0, seconds: 0.09, from: 520, to: 620, gain: 0.28, rasp: 0.6 },
    { at: 0.11, seconds: 0.09, from: 660, to: 700, gain: 0.28, rasp: 0.6 },
    { at: 0.22, seconds: 0.36, from: 920, to: 700, gain: 0.3, rasp: 0.6 },
  ],
  // Gone before you’ve looked up.
  quentin: [
    { at: 0, seconds: 0.09, from: 2900, to: 2400, gain: 0.2 },
    { at: 0.1, seconds: 0.14, from: 3100, to: 2100, gain: 0.2 },
  ],
}
