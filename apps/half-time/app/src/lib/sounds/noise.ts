import { synthBuffer, synthNoise } from '@ld/game'

const SECONDS = 3
const SAMPLE_RATE = 22050

/** Three seconds of hiss to play round and round. Everything here that is not a tone is this, filtered. */
export function hiss(context: AudioContext, seed: number): AudioBuffer {
  const next = synthNoise(seed)
  return synthBuffer(context, Float32Array.from({ length: SECONDS * SAMPLE_RATE }, () => next() * 0.5))
}

export interface Voice {
  /** How loud, from 0 to 1. Slides there, so nothing clicks. */
  setLevel: (level: number) => void
  stop: () => void
}

const SLIDE = 0.12

/** A band of hiss between two pitches: steam, or a crowd a long way off. */
export function startHiss(context: AudioContext, output: AudioNode, buffer: AudioBuffer, { from, to, loudest }: { from: number, to: number, loudest: number }): Voice {
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const low = context.createBiquadFilter()
  low.type = 'highpass'
  low.frequency.value = from
  const high = context.createBiquadFilter()
  high.type = 'lowpass'
  high.frequency.value = to
  const gain = context.createGain()
  gain.gain.value = 0
  source.connect(low).connect(high).connect(gain).connect(output)
  source.start()
  return {
    setLevel: level => gain.gain.setTargetAtTime(level * loudest, context.currentTime, SLIDE),
    stop() {
      source.stop()
      gain.disconnect()
    },
  }
}
