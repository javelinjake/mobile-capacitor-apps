import type { AudioManager } from '@ld/game'
import type { CarNoise, Engine } from './engine'
import type { Blip } from './noises'
import { createAudioManager, synthBuffer } from '@ld/game'
import { startEngine } from './engine'
import { BLIPS, blipSamples } from './noises'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone’s silent switch turns off, and it stops while the app is away.
 */
let context: AudioContext | null = null
let master: GainNode | null = null
let blips: AudioManager | null = null
let engine: Engine | null = null
let isAllowed = true
let isAway = false

function setLoudness() {
  if (context && master)
    master.gain.setTargetAtTime(isAllowed && !isAway ? 1 : 0, context.currentTime, 0.05)
  blips?.setSfxEnabled(isAllowed && !isAway)
}

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSound() {
  if (!isAllowed || typeof AudioContext === 'undefined')
    return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
    blips = createAudioManager({ sfx: Object.fromEntries(BLIPS.map(name => [name, name])), music: {} }, {
      context,
      loadBuffer: async (audio, name) => synthBuffer(audio, blipSamples(name as Blip)),
    })
    void blips.preload()
    setLoudness()
  }
  if (context.state !== 'running')
    void context.resume().catch(() => undefined)
}

export function setSoundAllowed(allowed: boolean) {
  isAllowed = allowed
  setLoudness()
}

/** The app has been left, or come back to. */
export function setSoundAway(away: boolean) {
  isAway = away
  setLoudness()
}

export function playBlip(blip: Blip) {
  void blips?.playSfx(blip, 0.7).catch(() => undefined)
}

/** The engine follows the car from here. Starts itself, so a lap that began before the sound was ready still has one. */
export function followCar(car: CarNoise) {
  if (!isAllowed || !context || !master)
    return
  engine ??= startEngine(context, master)
  engine.follow(car)
}

export function stopCar() {
  engine?.stop()
  engine = null
}
