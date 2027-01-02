import { addTone, clipSamples, createAudioManager, SYNTH_SAMPLE_RATE, synthBuffer, synthNoise } from '@ld/game'
import { renderNow } from './clock'
import { getPrefs } from './prefs'

/**
 * The game's sounds, made in memory (there are no audio files). Off with the Sound switch in Settings, and silent while
 * the app is in the background.
 */
const LATE_MS = 150
const DIGS = 4

/** A thud of earth: low noise that dies away, over a knock. */
function thud(samples: Float32Array, { at = 0, seed, seconds, tone, gain, rough }: { at?: number, seed: number, seconds: number, tone: number, gain: number, rough: number }) {
  const noise = synthNoise(seed)
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  let low = 0
  for (let n = 0; n < seconds * SYNTH_SAMPLE_RATE && from + n < samples.length; n++) {
    const t = n / SYNTH_SAMPLE_RATE
    low += (noise() - low) * rough
    samples[from + n]! += low * gain * Math.exp(-t * 7 / seconds) * Math.min(1, n / 40)
  }
  addTone(samples, { at, seconds, frequency: tone, slideTo: tone * 0.6, gain: gain * 0.5, decay: 9 / seconds })
}

/** Notes one after another, each ringing over the next. */
function run(notes: readonly number[], step: number, seconds: number, decay: number, gain = 0.38) {
  return (samples: Float32Array) => notes.forEach((frequency, n) => addTone(samples, { at: n * step, seconds, frequency, gain, decay }))
}

const SOUNDS: Record<string, { seconds: number, draw: (samples: Float32Array) => void }> = {
  lump: {
    seconds: 0.5,
    draw: (s) => {
      thud(s, { seed: 40, seconds: 0.16, tone: 90, gain: 0.9, rough: 0.3 })
      run([1319, 1760, 2093], 0.05, 0.3, 12, 0.26)(s)
    },
  },
  buy: {
    seconds: 0.24,
    draw: (s) => {
      addTone(s, { at: 0, seconds: 0.1, frequency: 988, gain: 0.3, decay: 26 })
      addTone(s, { at: 0.06, seconds: 0.18, frequency: 1319, gain: 0.34, decay: 16 })
    },
  },
  double: { seconds: 0.7, draw: run([659, 880, 1109, 1319], 0.07, 0.4, 8) },
  hire: {
    seconds: 0.7,
    draw: (s) => {
      thud(s, { seed: 3, seconds: 0.2, tone: 70, gain: 1, rough: 0.16 })
      run([523, 784], 0.13, 0.4, 7)(s)
    },
  },
  find: { seconds: 1.1, draw: run([784, 988, 1175, 1568], 0.09, 0.6, 5) },
  place: { seconds: 1.9, draw: run([392, 494, 587, 784, 988], 0.15, 1.1, 2.6, 0.3) },
  // Down a bit, for Dave.
  dave: {
    seconds: 1.1,
    draw: s => [[311, 294], [277, 262], [247, 196]].forEach(([frequency, slideTo], n) => addTone(s, { at: n * 0.24, seconds: n === 2 ? 0.6 : 0.24, frequency: frequency!, slideTo, gain: 0.4, decay: 3 })),
  },
  faster: { seconds: 0.35, draw: s => addTone(s, { at: 0, seconds: 0.32, frequency: 330, slideTo: 740, gain: 0.34, decay: 5 }) },
  fill: {
    seconds: 2.3,
    draw: (s) => {
      for (let n = 0; n < 15; n++)
        thud(s, { at: n * 0.13, seed: 60 + n, seconds: 0.3, tone: 60 + n * 5, gain: 0.55, rough: 0.14 })
      run([523, 659, 784], 0.1, 0.4, 6)(s.subarray(Math.floor(1.9 * SYNTH_SAMPLE_RATE)))
    },
  },
  through: { seconds: 3, draw: run([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.18, 1.2, 2.2, 0.28) },
}
for (let n = 0; n < DIGS; n++)
  SOUNDS[`dig${n}`] = { seconds: 0.16, draw: s => thud(s, { seed: 20 + n, seconds: 0.13, tone: 96 + n * 14, gain: 0.85, rough: 0.2 + n * 0.05 }) }

export type SoundName = 'lump' | 'buy' | 'double' | 'hire' | 'find' | 'place' | 'dave' | 'faster' | 'fill' | 'through'

let manager: ReturnType<typeof createAudioManager> | null = null
let digs = 0

/** Made on the first tap: a web view only lets a page make sound after one. */
function audio() {
  if (!manager && typeof AudioContext !== 'undefined') {
    manager = createAudioManager({ sfx: Object.fromEntries(Object.keys(SOUNDS).map(name => [name, name])), music: {} }, {
      loadBuffer: async (context, name) => {
        const { seconds, draw } = SOUNDS[name]!
        const samples = new Float32Array(Math.floor(seconds * SYNTH_SAMPLE_RATE))
        draw(samples)
        return synthBuffer(context, clipSamples(samples))
      },
    })
    void manager.preload().catch(() => {})
  }
  return manager
}

function play(name: string, touched: boolean) {
  // Only a touch may start the audio. What happens by itself before the first one is silent.
  if (!getPrefs().sound || (!manager && !touched))
    return
  const player = audio()
  if (!player)
    return
  // One that could not start at once is dropped: played late, a run of taps would come out as a burst.
  const asked = renderNow()
  void player.unlock().then(() => renderNow() - asked < LATE_MS ? player.playSfx(name) : undefined).catch(() => {})
}

/** A sound that answers a touch. */
export function playSound(name: SoundName) {
  play(name, true)
}

/** A sound for something that happened by itself. */
export function playNews(name: SoundName) {
  play(name, false)
}

/** A tap's thud, a different one each time. */
export function playDig() {
  digs++
  play(`dig${digs % DIGS}`, true)
}
