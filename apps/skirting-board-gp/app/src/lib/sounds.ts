import { addTone, clipSamples, createAudioManager, SYNTH_SAMPLE_RATE, synthBuffer } from '@ld/game'
import { renderNow } from './clock'
import { getPrefs } from './prefs'

/**
 * The game's sounds, made in memory (there are no audio files). Taps climb in pitch as the turbo fills, so the ear
 * knows it is coming. Off with the Sound switch in Settings, and silent while the app is in the background.
 */
const TAP_STEPS = 6
const LATE_MS = 150
/** Five notes of a pentatonic scale and the octave: any run of them sounds right. */
const TAP_NOTES = [523, 587, 659, 784, 880, 1047]

const SOUNDS: Record<string, { seconds: number, draw: (samples: Float32Array) => void }> = {
  lucky: { seconds: 0.4, draw: s => [1047, 1319, 1568].forEach((frequency, index) => addTone(s, { at: index * 0.06, seconds: 0.26, frequency, gain: 0.4, decay: 12 })) },
  buy: {
    seconds: 0.22,
    draw: (s) => {
      addTone(s, { at: 0, seconds: 0.1, frequency: 392, gain: 0.45, decay: 22 })
      addTone(s, { at: 0.07, seconds: 0.15, frequency: 784, gain: 0.45, decay: 16 })
    },
  },
  turbo: {
    seconds: 0.9,
    draw: (s) => {
      addTone(s, { at: 0, seconds: 0.8, frequency: 110, slideTo: 520, gain: 0.5, decay: 1.8 })
      addTone(s, { at: 0, seconds: 0.8, frequency: 165, slideTo: 780, gain: 0.3, decay: 1.8 })
    },
  },
  build: { seconds: 1.3, draw: s => [392, 523, 659, 784, 1047].forEach((frequency, index) => addTone(s, { at: index * 0.13, seconds: 0.6, frequency, gain: 0.4, decay: 5 })) },
  light: { seconds: 0.25, draw: s => addTone(s, { at: 0, seconds: 0.2, frequency: 440, gain: 0.45, decay: 14 }) },
  go: { seconds: 0.6, draw: s => [880, 1320].forEach(frequency => addTone(s, { at: 0, seconds: 0.55, frequency, gain: 0.35, decay: 6 })) },
  medal: { seconds: 1.6, draw: s => [523, 659, 784, 1047, 784, 1047].forEach((frequency, index) => addTone(s, { at: index * 0.14, seconds: index === 5 ? 0.8 : 0.3, frequency, gain: 0.4, decay: index === 5 ? 3.5 : 9 })) },
  flag: { seconds: 0.5, draw: s => [392, 330].forEach((frequency, index) => addTone(s, { at: index * 0.16, seconds: 0.3, frequency, gain: 0.4, decay: 9 })) },
  battery: { seconds: 0.4, draw: s => addTone(s, { at: 0, seconds: 0.35, frequency: 440, slideTo: 1320, gain: 0.5, decay: 6 }) },
}
TAP_NOTES.forEach((frequency, step) => {
  SOUNDS[`tap${step}`] = {
    seconds: 0.07,
    draw: (s) => {
      addTone(s, { at: 0, seconds: 0.07, frequency, gain: 0.32, decay: 55 })
      addTone(s, { at: 0, seconds: 0.03, frequency: frequency * 3, gain: 0.08, decay: 120 })
    },
  }
})

export type SoundName = 'lucky' | 'buy' | 'turbo' | 'build' | 'battery' | 'light' | 'go' | 'medal' | 'flag'

let manager: ReturnType<typeof createAudioManager> | null = null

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

function playNamed(name: string) {
  if (!getPrefs().sound)
    return
  const player = audio()
  if (!player)
    return
  // Nearly every sound answers a touch, so this also wakes audio the phone has put to sleep. One that could not start at once
  // is dropped: played late, a run of taps would come out as a burst.
  const asked = renderNow()
  void player.unlock().then(() => renderNow() - asked < LATE_MS ? player.playSfx(name) : undefined).catch(() => {})
}

export function playSound(name: SoundName) {
  playNamed(name)
}

/** A tap's tick, higher the fuller the turbo is (`charge` from 0 to 1). */
export function playTap(charge: number) {
  playNamed(`tap${Math.min(TAP_STEPS - 1, Math.floor(charge * TAP_STEPS))}`)
}
