import type { AudioManager } from '@ld/game'
import type { Voice } from './noise'
import type { OneShot } from './one-shots'
import { createAudioManager, synthBuffer } from '@ld/game'
import { hiss, startHiss } from './noise'
import { ONE_SHOTS, samplesOf } from './one-shots'
import { CALM } from './sea'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone’s silent switch turns off, and it stops while the app is away.
 */
let context: AudioContext | null = null
let master: GainNode | null = null
let shots: AudioManager | null = null
/** The low roar of a wave, and the fizz of its edge, which only comes up when it is a big one. */
let sea: { roar: Voice, fizz: Voice } | null = null
let isAllowed = true
let isAway = false
/** 0 on screens with no sea to hear. */
let seaLevel = 0

function setLoudness() {
  if (context && master)
    master.gain.setTargetAtTime(isAllowed && !isAway ? 1 : 0, context.currentTime, 0.05)
  shots?.setSfxEnabled(isAllowed && !isAway)
}

function moveSea() {
  sea?.roar.setLevel(seaLevel)
  sea?.fizz.setLevel(Math.max(0, seaLevel - CALM) ** 1.5)
}

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSounds() {
  if (typeof AudioContext === 'undefined')
    return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.gain.value = 0
    master.connect(context.destination)
    const names = Object.fromEntries(ONE_SHOTS.map(name => [name, name]))
    shots = createAudioManager({ sfx: names, music: {} }, {
      context,
      loadBuffer: async (audio, name) => synthBuffer(audio, samplesOf(name as OneShot)),
    })
    void shots.preload()
    sea = {
      roar: startHiss(context, master, hiss(context, 3), { from: 60, to: 620, loudest: 0.75 }),
      fizz: startHiss(context, master, hiss(context, 11), { from: 1500, to: 6500, loudest: 0.22 }),
    }
    moveSea()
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
export function setSoundsAway(away: boolean) {
  isAway = away
  setLoudness()
}

export function playSound(sound: OneShot, loudness = 1) {
  void shots?.playSfx(sound, loudness).catch(() => undefined)
}

/** From 0, which is silence, to 1. */
export function setSea(level: number) {
  if (level === seaLevel)
    return
  seaLevel = level
  moveSea()
}
