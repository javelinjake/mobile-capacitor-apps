import type { ApartSound } from './small-apart'
import type { BeachSound } from './small-beach'
import type { BenchSound } from './small-bench'
import type { BigDaySound } from './small-big-days'
import type { CreakSound } from './small-creak'
import type { HouseSound } from './small-house'
import type { LightSound } from './small-light'
import type { PierSound } from './small-pier'
import type { PlateSound } from './small-plate'
import type { RattleSound } from './small-rattle'
import type { WobbleSound } from './small-wobble'
import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'
import { addCall, addHush, away } from './draw'
import { APART_DRAWINGS } from './small-apart'
import { BEACH_DRAWINGS } from './small-beach'
import { BENCH_DRAWINGS } from './small-bench'
import { BIG_DAY_DRAWINGS } from './small-big-days'
import { CREAK_DRAWINGS } from './small-creak'
import { HOUSE_DRAWINGS } from './small-house'
import { LIGHT_DRAWINGS } from './small-light'
import { PIER_DRAWINGS } from './small-pier'
import { PLATE_DRAWINGS } from './small-plate'
import { RATTLE_DRAWINGS } from './small-rattle'
import { WOBBLE_DRAWINGS } from './small-wobble'

/** Every short sound, drawn from arithmetic, so there is no file to load. None is as good as the click, on purpose. */
export interface Drawing {
  seconds: number
  draw: (samples: Float32Array) => void
}

/** A soft snap: a tick of noise as the plastic gives, then a small wooden knock as it lands. */
export function drawClick(samples: Float32Array) {
  const noise = synthNoise(7)
  const snap = Math.floor(0.012 * SYNTH_SAMPLE_RATE)
  for (let index = 0; index < snap; index++)
    samples[index]! += noise() * 0.28 * (1 - index / snap)
  addTone(samples, { at: 0.004, seconds: 0.05, frequency: 1450, slideTo: 900, gain: 0.3, decay: 90 })
  addTone(samples, { at: 0.03, seconds: 0.12, frequency: 330, slideTo: 210, gain: 0.55, decay: 42 })
  return clipSamples(samples)
}

/** Two soft notes, a fifth apart, from anywhere in the village. */
function drawBeep(samples: Float32Array) {
  for (const [at, frequency] of [[0, 740], [0.15, 1109]] as const) {
    addTone(samples, { at, seconds: 0.24, frequency, gain: 0.1, decay: 13 })
    addTone(samples, { at, seconds: 0.24, frequency: frequency * 3, gain: 0.013, decay: 24 })
  }
}

function drawPage(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.2, gain: 0.07, seed: 11, middle: through => 1400 + 1900 * through, narrow: 0.9 })
  addHush(samples, { at: 0.17, seconds: 0.09, gain: 0.05, seed: 12, middle: () => 2600, narrow: 0.7, level: away })
}

/** Two pound coins meeting: no tune in it. */
function drawCoin(samples: Float32Array) {
  for (const [at, gain] of [[0, 1], [0.075, 0.6]] as const) {
    addTone(samples, { at, seconds: 0.22, frequency: 2310, gain: 0.08 * gain, decay: 26 })
    addTone(samples, { at, seconds: 0.2, frequency: 3470, gain: 0.06 * gain, decay: 32 })
    addTone(samples, { at, seconds: 0.1, frequency: 5230, gain: 0.03 * gain, decay: 60 })
  }
}

function drawDoor(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.03, frequency: 1900, slideTo: 1300, gain: 0.12, decay: 150 })
  addCall(samples, { at: 0.03, seconds: 0.2, gain: 0.025, hertz: through => 330 + 90 * through, overtones: [1, 0.6, 0.5, 0.3] })
  addTone(samples, { at: 0.25, seconds: 0.14, frequency: 190, slideTo: 120, gain: 0.26, decay: 34 })
  addHush(samples, { at: 0.25, seconds: 0.06, gain: 0.3, seed: 21, middle: () => 700, narrow: 0.8, level: away })
}

/** Struck twice, as you would to clear somebody off the rails. */
function drawTramBell(samples: Float32Array) {
  for (const [at, gain] of [[0, 1], [0.27, 0.85]] as const) {
    // A bell's overtones are not in tune with it, which is how you know it is a bell.
    for (const [multiple, level, decay] of [[1, 0.075, 5], [2.01, 0.037, 7], [2.76, 0.03, 10], [5.4, 0.01, 20]] as const)
      addTone(samples, { at, seconds: 0.95, frequency: 1046 * multiple, gain: level * gain, decay })
  }
}

function drawDrawer(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.26, gain: 0.36, seed: 31, middle: through => 420 + 260 * through, narrow: 1.1, level: through => through * (1 - through ** 8) })
  addTone(samples, { at: 0.25, seconds: 0.1, frequency: 230, slideTo: 170, gain: 0.2, decay: 48 })
}

function drawCallipers(samples: Float32Array) {
  for (const [at, frequency, gain] of [[0, 2900, 0.1], [0.045, 4100, 0.16]] as const) {
    addTone(samples, { at, seconds: 0.05, frequency, gain, decay: 95 })
    addTone(samples, { at, seconds: 0.03, frequency: frequency * 0.37, gain: gain * 0.8, decay: 130 })
  }
}

/** The callipers again, and the bleep they give when they have it. One note, so it is not the printer saying it has finished. */
function drawSpotOn(samples: Float32Array) {
  drawCallipers(samples)
  addTone(samples, { at: 0.05, seconds: 0.13, frequency: 1976, gain: 0.1, decay: 18 })
  addTone(samples, { at: 0.05, seconds: 0.13, frequency: 1976 * 3, gain: 0.012, decay: 30 })
}

function drawStamp(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.12, frequency: 260, slideTo: 130, gain: 0.34, decay: 40 })
  addHush(samples, { at: 0, seconds: 0.05, gain: 0.3, seed: 41, middle: () => 1100, narrow: 0.7, level: away })
  addHush(samples, { at: 0.11, seconds: 0.07, gain: 0.05, seed: 42, middle: () => 2400, narrow: 0.8 })
}

/** A small engine two gardens away, with a door shut on it, and then going off up the hill. */
function drawVan(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.13, frequency: 150, slideTo: 95, gain: 0.2, decay: 36 })
  addHush(samples, { at: 0, seconds: 0.06, gain: 0.16, seed: 61, middle: () => 620, narrow: 0.8, level: away })
  // Each knock of the engine is a little fainter than the last, and a little faster.
  for (let knock = 0, at = 0.26; knock < 15; knock++, at += 0.082 - knock * 0.0018) {
    const gain = 0.13 * (1 - knock / 16)
    addTone(samples, { at, seconds: 0.1, frequency: 92 + knock * 2, slideTo: 70, gain, decay: 34 })
    addHush(samples, { at, seconds: 0.04, gain: gain * 0.4, seed: 62 + knock, middle: () => 480, narrow: 0.8, level: away })
  }
}

/** Tape coming off in one go, and the flaps. */
function drawParcel(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.24, gain: 0.16, seed: 81, middle: through => 1700 + 2600 * through, narrow: 1.2, level: through => (0.4 + 0.6 * through) * Math.min(1, (1 - through) * 12) })
  for (const [at, gain] of [[0.3, 1], [0.39, 0.7]] as const) {
    addTone(samples, { at, seconds: 0.09, frequency: 210, slideTo: 140, gain: 0.2 * gain, decay: 50 })
    addHush(samples, { at, seconds: 0.07, gain: 0.2 * gain, seed: 82, middle: () => 900, narrow: 0.7, level: away })
  }
}

/** Two notes, one after the other, from something that was very pleased to be asked. */
function drawHorn(samples: Float32Array) {
  for (const [at, hertz] of [[0, 311], [0.3, 392]] as const)
    addCall(samples, { at, seconds: 0.42, gain: 0.07, hertz: () => hertz, overtones: [0.6, 1, 0.7, 0.5, 0.25, 0.12], level: through => Math.min(1, through * 14) * Math.min(1, (1 - through) * 6) })
}

/** Joints in the rail: two and then two, as each pair of wheels goes over. */
const WHEELS = [0.35, 0.47, 0.95, 1.07, 1.5, 1.62, 2.05, 2.17, 2.62, 2.74] as const

/** A whole train going over the top of you. It comes, and it goes, and there is a good deal of it in the middle. */
function drawTrain(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 3.4, gain: 0.7, seed: 61, middle: () => 210, narrow: 1.1 })
  addHush(samples, { at: 0.2, seconds: 3, gain: 0.12, seed: 62, middle: through => 900 - 250 * through, narrow: 0.8 })
  for (const at of WHEELS)
    addTone(samples, { at, seconds: 0.16, frequency: 132, slideTo: 84, gain: 0.2 * Math.sin(Math.PI * at / 3.2), decay: 28 })
}

/** Cups, spoons, a window, and a gnome. Everything that can. */
function drawCups(samples: Float32Array) {
  for (let shake = 0; shake < 34; shake++) {
    const at = 0.3 + shake * 0.075
    const hertz = [2350, 3120, 1780, 2790, 4010][shake % 5]!
    const isNear = Math.sin(Math.PI * shake / 34)
    addTone(samples, { at, seconds: 0.08, frequency: hertz, gain: 0.045 * isNear, decay: 60 })
    addTone(samples, { at: at + 0.02, seconds: 0.05, frequency: hertz * 0.31, gain: 0.05 * isNear, decay: 90 })
  }
}

/** The clock at Much Rattling: big, round and golden, and it goes on. Its overtones are a bell’s, and lower than the tram’s. */
function drawBong(samples: Float32Array) {
  for (const [multiple, level, decay] of [[0.5, 0.1, 0.9], [1, 0.16, 1.1], [1.19, 0.07, 1.6], [1.5, 0.06, 1.8], [2, 0.09, 2.1], [2.74, 0.04, 3.4], [4.07, 0.02, 6]] as const)
    addTone(samples, { at: 0, seconds: 3.6, frequency: 262 * multiple, gain: level, decay })
  addTone(samples, { at: 0, seconds: 0.08, frequency: 520, slideTo: 300, gain: 0.12, decay: 60 })
}

/** Barely there. The second foot is a shade lower than the first. */
function step(knock: { hertz: number, gain: number }, hush: { hertz: number, gain: number, seconds: number }, foot: number): Drawing {
  return {
    seconds: 0.1,
    draw(samples) {
      addTone(samples, { at: 0, seconds: 0.07, frequency: knock.hertz * (foot ? 0.9 : 1), slideTo: knock.hertz * 0.7, gain: knock.gain, decay: 60 })
      addHush(samples, { at: 0, seconds: hush.seconds, gain: hush.gain, seed: 51 + foot, middle: () => hush.hertz * (foot ? 0.88 : 1), narrow: 0.8, level: away })
    },
  }
}

export const GROUNDS = ['indoors', 'path', 'grass', 'planks', 'sand'] as const
export type Ground = typeof GROUNDS[number]

const STEPS: Record<Ground, (foot: number) => Drawing> = {
  indoors: foot => step({ hertz: 230, gain: 0.05 }, { hertz: 900, gain: 0.07, seconds: 0.035 }, foot),
  path: foot => step({ hertz: 160, gain: 0.02 }, { hertz: 1900, gain: 0.04, seconds: 0.055 }, foot),
  grass: foot => step({ hertz: 130, gain: 0.01 }, { hertz: 2700, gain: 0.02, seconds: 0.09 }, foot),
  planks: foot => step({ hertz: 330, gain: 0.07 }, { hertz: 700, gain: 0.05, seconds: 0.04 }, foot),
  sand: foot => step({ hertz: 110, gain: 0.015 }, { hertz: 1500, gain: 0.03, seconds: 0.08 }, foot),
}

export type SmallSound = 'click' | 'beep' | 'page' | 'coin' | 'door' | 'tram-bell' | 'drawer' | 'callipers' | 'spot-on' | 'stamp' | 'van' | 'parcel' | 'horn' | 'train' | 'cups' | 'bong' | `step-${Ground}` | BenchSound | ApartSound | BeachSound | BigDaySound | CreakSound | RattleSound | WobbleSound | HouseSound | LightSound | PierSound | PlateSound

/** What there is to load, by name. A step has two, one for each foot. */
export const DRAWINGS: Readonly<Record<string, Drawing>> = {
  'click': { seconds: 0.16, draw: drawClick },
  'beep': { seconds: 0.42, draw: drawBeep },
  'page': { seconds: 0.28, draw: drawPage },
  'coin': { seconds: 0.32, draw: drawCoin },
  'door': { seconds: 0.42, draw: drawDoor },
  'tram-bell': { seconds: 1.25, draw: drawTramBell },
  'drawer': { seconds: 0.37, draw: drawDrawer },
  'callipers': { seconds: 0.11, draw: drawCallipers },
  'spot-on': { seconds: 0.2, draw: drawSpotOn },
  'stamp': { seconds: 0.2, draw: drawStamp },
  'van': { seconds: 1.5, draw: drawVan },
  'parcel': { seconds: 0.52, draw: drawParcel },
  'horn': { seconds: 0.75, draw: drawHorn },
  'train': { seconds: 3.5, draw: drawTrain },
  'cups': { seconds: 3, draw: drawCups },
  'bong': { seconds: 3.6, draw: drawBong },
  ...BENCH_DRAWINGS,
  ...APART_DRAWINGS,
  ...BEACH_DRAWINGS,
  ...CREAK_DRAWINGS,
  ...RATTLE_DRAWINGS,
  ...WOBBLE_DRAWINGS,
  ...HOUSE_DRAWINGS,
  ...LIGHT_DRAWINGS,
  ...PIER_DRAWINGS,
  ...PLATE_DRAWINGS,
  ...BIG_DAY_DRAWINGS,
  ...Object.fromEntries(GROUNDS.flatMap(ground => [0, 1].map(foot => [footstep(ground, foot), STEPS[ground](foot)]))),
}

export function footstep(ground: Ground, foot: number): string {
  return `step-${ground} ${foot}`
}

export function drawSmall(name: string): Float32Array {
  const drawing = DRAWINGS[name]
  if (!drawing)
    throw new Error(`No sound called "${name}".`)
  const samples = new Float32Array(Math.floor(drawing.seconds * SYNTH_SAMPLE_RATE))
  drawing.draw(samples)
  return clipSamples(samples)
}
