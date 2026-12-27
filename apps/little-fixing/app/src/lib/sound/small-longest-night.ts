import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Longest Night: glass, and small flames, and everybody being quiet at the same time. */

/** Five notes that never quarrel, twice over. Whichever lamps you touch, and in whatever order, it is some sort of tune. */
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880] as const
export const LAMP_NOTES = NOTES.length

/** A jam jar, tapped with a fingernail. Glass has a second note in it, a bit too high to be polite. */
function jar(samples: Float32Array, at: number, hertz: number, gain: number) {
  addTone(samples, { at, seconds: 0.9, frequency: hertz, gain, decay: 5 })
  addTone(samples, { at, seconds: 0.4, frequency: hertz * 2.76, gain: gain * 0.18, decay: 14 })
}

/** A match, and then the note. */
function drawLamp(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.32, gain: 0.1, seed: 501, middle: through => 2900 - 1500 * through, narrow: 1, level: through => Math.min(1, through * 14) * (1 - through) ** 1.5 })
  jar(samples, 0.2, 523, 0.17)
  jar(samples, 0.36, 784, 0.12)
}

/** Up it goes, and on with a click. */
function drawTop(samples: Float32Array) {
  for (const [step, hertz] of [392, 440, 523].entries())
    addTone(samples, { at: step * 0.09, seconds: 0.12, frequency: hertz, gain: 0.08, decay: 22 })
  addTone(samples, { at: 0.34, seconds: 0.06, frequency: 1250, slideTo: 700, gain: 0.12, decay: 60 })
  jar(samples, 0.38, 659, 0.16)
  jar(samples, 0.46, 988, 0.1)
}

/** All the ones that are left, from the bottom of the tree to the top. */
function drawRest(samples: Float32Array) {
  for (let lamp = 0; lamp < 14; lamp++)
    jar(samples, lamp * 0.13, NOTES[Math.min(NOTES.length - 1, Math.floor(lamp * 0.72))]!, 0.075 + lamp * 0.002)
}

/** The top of a hill, in December: wind, and a long way down, the sea. */
function drawHill(samples: Float32Array) {
  for (const [index, at] of [0, 1.7].entries())
    addHush(samples, { at, seconds: 3, gain: 0.12 - index * 0.03, seed: 511 + index, middle: through => 420 + 300 * Math.sin(Math.PI * through), narrow: 1.1, level: swell })
  addHush(samples, { at: 0.6, seconds: 3.6, gain: 0.08, seed: 513, middle: () => 210, narrow: 0.6, level: swell })
}

/** It comes on, and it goes round. A long low chord, and everybody breathing in. */
function drawLight(samples: Float32Array) {
  const seconds = 5
  for (const [index, hertz] of [131, 196, 262, 330, 392].entries())
    addCall(samples, { at: index * 0.22, seconds: seconds - index * 0.22, gain: 0.075 - index * 0.007, hertz: () => hertz, overtones: [1, 0.3, 0.08], level: through => Math.min(1, through * 3.2) * (1 - through) ** 1.2 })
  addHush(samples, { at: 0.2, seconds: 1.3, gain: 0.07, seed: 521, middle: through => 900 + 800 * through, narrow: 0.9, level: swell })
  addTone(samples, { at: 0, seconds: 0.3, frequency: 92, slideTo: 70, gain: 0.14, decay: 14 })
  addHush(samples, { at: 0, seconds: 0.07, gain: 0.08, seed: 522, middle: () => 1100, narrow: 1, level: away })
}

type LampNote = `longest-note-${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}`
export type LongestNightSound = 'longest-lamp' | 'longest-top' | 'longest-rest' | 'longest-hill' | 'longest-light' | LampNote

const lampNotes = Object.fromEntries(NOTES.map((hertz, note) => [`longest-note-${note}`, { seconds: 1, draw: (samples: Float32Array) => jar(samples, 0, hertz, 0.15) }])) as Record<LampNote, Drawing>

export const LONGEST_NIGHT_DRAWINGS: Readonly<Record<LongestNightSound, Drawing>> = {
  'longest-lamp': { seconds: 1.4, draw: drawLamp },
  'longest-top': { seconds: 1.5, draw: drawTop },
  'longest-rest': { seconds: 2.7, draw: drawRest },
  'longest-hill': { seconds: 4.8, draw: drawHill },
  'longest-light': { seconds: 5.1, draw: drawLight },
  ...lampNotes,
}
