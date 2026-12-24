import { SYNTH_SAMPLE_RATE, synthBuffer, synthNoise } from '@ld/game'

/** A pub behind you: a murmur in the pitch of voices, over a lower one that is mostly the room. */
const SECONDS = 6
const VOICES = 9
const LOUDEST = 0.2
/** Everybody has stopped to watch, but nobody has left. */
export const HUSHED = 0.08
const GOES_QUIET_IN = 0.35
const COMES_BACK_IN = 1.2

/**
 * Six seconds of people talking, made from hiss that rises and falls nine ways at once, at about the speed people speak.
 * The ends meet, so it goes round without a click.
 */
export function murmur(seed: number): Float32Array {
  const noise = synthNoise(seed)
  const length = SECONDS * SYNTH_SAMPLE_RATE
  const voices = Array.from({ length: VOICES }, (_, place) => ({
    // Whole turns in six seconds, so the end is where the start was.
    syllables: 12 + Math.round((noise() + 1) * 7),
    breaths: 1 + place % 3,
    offset: (noise() + 1) * Math.PI,
  }))
  let muffled = 0
  return Float32Array.from({ length }, (_, index) => {
    const turn = index / length * Math.PI * 2
    let talk = 0
    for (const { syllables, breaths, offset } of voices)
      talk += Math.max(0, Math.sin(turn * syllables + offset)) * Math.max(0, Math.sin(turn * breaths + offset * 2))
    muffled = muffled * 0.72 + noise() * 0.28
    return muffled * (0.25 + talk / VOICES * 1.6)
  })
}

export interface PubNoise {
  /** One dart can win it, or that moment has passed. */
  hush: (isQuiet: boolean) => void
  stop: () => void
}

export function startPubNoise(context: AudioContext, output: AudioNode): PubNoise {
  const source = context.createBufferSource()
  source.buffer = synthBuffer(context, murmur(23))
  source.loop = true
  const low = context.createBiquadFilter()
  low.type = 'highpass'
  low.frequency.value = 180
  const high = context.createBiquadFilter()
  high.type = 'lowpass'
  high.frequency.value = 1100
  const gain = context.createGain()
  gain.gain.value = 0
  source.connect(low).connect(high).connect(gain).connect(output)
  source.start()
  gain.gain.setTargetAtTime(LOUDEST, context.currentTime, COMES_BACK_IN)

  return {
    hush(isQuiet) {
      gain.gain.setTargetAtTime(LOUDEST * (isQuiet ? HUSHED : 1), context.currentTime, isQuiet ? GOES_QUIET_IN : COMES_BACK_IN)
    },
    stop() {
      gain.gain.setTargetAtTime(0, context.currentTime, 0.15)
      source.stop(context.currentTime + 1)
    },
  }
}
