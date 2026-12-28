import { clamp } from '@ld/utils/number/clamp'
import { hissBuffer } from './noises'

/** What there is to hear at this moment. */
export interface CarNoise {
  /** Units a second. */
  speed: number
  /** How fast it is going sideways. */
  slide: number
  isOnSand: boolean
  /** How far it is out from the middle of the road, to the left (-1) or right (1). 1 is the edge, and more is the sand. */
  side: number
  /** Your own ghost: how fast it is going, and how far off. */
  ghost: { speed: number, apart: number } | null
}

export interface Engine {
  follow: (car: CarNoise) => void
  stop: () => void
}

const TOP = 235
/** Quick enough to hear a corner, slow enough to glide. */
const GLIDE = 0.05
/** The kerb begins this far out. */
const KERB = 0.82

const pitchAt = (speed: number) => 52 + clamp(speed / TOP, 0, 1.2) * 118

/** How loud, how high and on which side everything is. Pulled out of the sound itself so it can be tested. */
export function mix({ speed, slide, isOnSand, side, ghost }: CarNoise) {
  const pace = clamp(speed / TOP, 0, 1.2)
  const sliding = clamp((Math.abs(slide) - 24) / 90, 0, 1)
  return {
    // The note rises with speed, and dips in a slide.
    pitch: pitchAt(speed) * (1 - sliding * 0.18),
    brightness: 380 + pace * 900,
    engine: 0.035 + pace * 0.035,
    tyres: isOnSand ? 0 : sliding * 0.14,
    rumble: Math.abs(side) < KERB ? 0 : clamp(pace, 0.25, 1) * (isOnSand ? 0.3 : 0.18),
    // Which way you are running wide.
    pan: clamp(side, -1, 1) * 0.8,
    ghostPitch: pitchAt(ghost?.speed ?? 0),
    // Yourself, getting further away.
    ghost: ghost ? 0.02 * clamp(1 - ghost.apart / 420, 0, 1) : 0,
  }
}

/** Two engines, the tyres and the kerb, until they are stopped. */
export function startEngine(context: AudioContext, output: AudioNode): Engine {
  const all = context.createGain()
  all.gain.value = 0
  all.connect(output)
  all.gain.setTargetAtTime(1, context.currentTime, 0.1)
  const pan = context.createStereoPanner()
  pan.connect(all)

  const motor = (to: AudioNode) => {
    const muffle = context.createBiquadFilter()
    muffle.type = 'lowpass'
    muffle.frequency.value = 500
    const gain = context.createGain()
    gain.gain.value = 0
    muffle.connect(gain).connect(to)
    const tones = ([['sawtooth', 1], ['square', 0.5]] as const).map(([type, ratio]) => {
      const tone = context.createOscillator()
      tone.type = type
      tone.connect(muffle)
      tone.start()
      return { tone, ratio }
    })
    return { muffle, gain, tones }
  }
  const mine = motor(pan)
  const ghost = motor(all)

  const hiss = context.createBufferSource()
  hiss.buffer = hissBuffer(context)
  hiss.loop = true
  const band = (type: BiquadFilterType, frequency: number) => {
    const filter = context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    const gain = context.createGain()
    gain.gain.value = 0
    hiss.connect(filter).connect(gain).connect(pan)
    return gain.gain
  }
  const tyres = band('bandpass', 1700)
  const rumble = band('lowpass', 260)
  hiss.start()

  return {
    follow(car) {
      const now = context.currentTime
      const to = mix(car)
      const slideTo = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, GLIDE)
      for (const { tone, ratio } of mine.tones)
        slideTo(tone.frequency, to.pitch * ratio)
      for (const { tone, ratio } of ghost.tones)
        slideTo(tone.frequency, to.ghostPitch * ratio)
      slideTo(mine.muffle.frequency, to.brightness)
      slideTo(mine.gain.gain, to.engine)
      slideTo(ghost.gain.gain, to.ghost)
      slideTo(tyres, to.tyres)
      slideTo(rumble, to.rumble)
      slideTo(pan.pan, to.pan)
    },
    stop() {
      const now = context.currentTime
      all.gain.cancelScheduledValues(now)
      all.gain.setTargetAtTime(0, now, 0.06)
      for (const { tone } of [...mine.tones, ...ghost.tones])
        tone.stop(now + 0.4)
      hiss.stop(now + 0.4)
    },
  }
}
