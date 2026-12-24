import { addTone, clipSamples, createAudioManager, SYNTH_SAMPLE_RATE, synthBuffer, synthNoise } from '@ld/game'
import { getPrefs } from './prefs'

/** The one sound so far: a part going in. Made from arithmetic, so there is no file to load. */
const CLICK_SECONDS = 0.16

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

let manager: ReturnType<typeof createAudioManager> | null = null

function audio() {
  if (!manager && typeof AudioContext !== 'undefined') {
    manager = createAudioManager({ sfx: { click: 'click' }, music: {} }, {
      loadBuffer: async context => synthBuffer(context, drawClick(new Float32Array(Math.floor(CLICK_SECONDS * SYNTH_SAMPLE_RATE)))),
    })
    void manager.preload().catch(() => {})
  }
  return manager
}

/** A web view only lets a page make a sound after a touch, and puts it to sleep again, so every touch wakes it. */
export function wakeSound() {
  if (getPrefs().hasSound)
    void audio()?.unlock().catch(() => {})
}

export function playClick() {
  if (getPrefs().hasSound)
    void audio()?.playSfx('click')
}
