import { humPitch, warning } from './levels'

const LOUDNESS = 0.11
const WARNING_LOUDNESS = 0.16
/** Quick enough to follow the needle, slow enough to glide. */
const GLIDE = 0.08
const CUT_FOR = 0.5

export interface Hum {
  follow: (hertz: number) => void
  /** A town has gone dark: dead silence for half a second. */
  cut: () => void
  stop: () => void
}

/** The best control in the game: a soft tone that says how it is going. */
export function startHum(context: AudioContext, output: AudioNode): Hum {
  const all = context.createGain()
  all.gain.value = 0
  all.connect(output)
  all.gain.setTargetAtTime(1, context.currentTime, 0.4)

  const voice = (type: OscillatorType, loudness: number) => {
    const tone = context.createOscillator()
    tone.type = type
    const gain = context.createGain()
    gain.gain.value = loudness
    tone.connect(gain).connect(all)
    tone.start()
    return { tone, gain }
  }
  const main = voice('sine', LOUDNESS)
  // An octave up and much quieter, because a phone’s speaker loses the bottom of the first one.
  const above = voice('triangle', LOUDNESS * 0.3)
  const low = voice('triangle', 0)

  return {
    follow(hertz) {
      const now = context.currentTime
      const pitch = humPitch(hertz)
      main.tone.frequency.setTargetAtTime(pitch, now, GLIDE)
      above.tone.frequency.setTargetAtTime(pitch * 2, now, GLIDE)
      const { level, pitch: warningPitch } = warning(hertz)
      low.tone.frequency.setTargetAtTime(warningPitch, now, GLIDE)
      low.gain.gain.setTargetAtTime(level * WARNING_LOUDNESS, now, GLIDE)
    },
    cut() {
      const now = context.currentTime
      all.gain.cancelScheduledValues(now)
      all.gain.setValueAtTime(0, now)
      all.gain.setTargetAtTime(1, now + CUT_FOR, 0.05)
    },
    stop() {
      const now = context.currentTime
      all.gain.cancelScheduledValues(now)
      all.gain.setTargetAtTime(0, now, 0.1)
      for (const { tone } of [main, above, low])
        tone.stop(now + 0.6)
    },
  }
}
