import type { Instrument } from './instruments'
import { evenOvertones, riseOf, tailOf, TREMBLE } from './instruments'

/** One note, on any instrument or in anybody's voice. */
export interface Note {
  hertz: number
  /** What it slides to by the end. The same as `hertz` by default. */
  slidesTo?: number
  /** When, on the audio clock. */
  at: number
  seconds: number
  gain: number
}

/** The waves and the tremble, made once for each audio context and shared by every note. */
export interface Band {
  play: (out: AudioNode, instrument: Instrument, note: Note) => OscillatorNode
}

export function createBand(context: BaseAudioContext): Band {
  const waves = new Map<Instrument, PeriodicWave>()
  const trembles = new Map<number, GainNode>()

  function waveOf(instrument: Instrument): PeriodicWave {
    const found = waves.get(instrument)
    if (found)
      return found
    // The first place is the wave's constant part, which a speaker cannot play.
    const sines = Float32Array.from([0, ...evenOvertones(instrument)])
    const wave = context.createPeriodicWave(new Float32Array(sines.length), sines, { disableNormalization: true })
    waves.set(instrument, wave)
    return wave
  }

  /** Every note that trembles as far shares one, so it costs two nodes and not two for each note. */
  function trembleOf(cents: number): GainNode {
    const found = trembles.get(cents)
    if (found)
      return found
    const source = context.createOscillator()
    const depth = context.createGain()
    source.frequency.value = TREMBLE
    depth.gain.value = cents
    source.connect(depth)
    source.start()
    trembles.set(cents, depth)
    return depth
  }

  return {
    play(out, instrument, { hertz, slidesTo, at, seconds, gain }) {
      const source = context.createOscillator()
      const volume = context.createGain()
      source.setPeriodicWave(waveOf(instrument))
      source.frequency.setValueAtTime(hertz, at)
      if (slidesTo)
        source.frequency.linearRampToValueAtTime(slidesTo, at + seconds)
      const tremble = instrument.trembles ? trembleOf(instrument.trembles) : null
      tremble?.connect(source.detune)

      // The curve `levelAt` works out: up, settle, and away.
      const rise = riseOf(instrument, seconds)
      volume.gain.setValueAtTime(0, at)
      volume.gain.linearRampToValueAtTime(gain, at + rise)
      volume.gain.setTargetAtTime(gain * instrument.holds, at + rise, instrument.settles)
      volume.gain.setTargetAtTime(0, at + seconds, instrument.stops)

      source.connect(volume).connect(out)
      source.addEventListener('ended', () => {
        volume.disconnect()
        tremble?.disconnect(source.detune)
      })
      source.start(at)
      source.stop(at + seconds + tailOf(instrument, seconds))
      return source
    },
  }
}
