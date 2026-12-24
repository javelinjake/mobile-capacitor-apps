import type { AudioManager } from '@ld/game'
import type { OneShot } from './one-shots'
import type { PubNoise } from './pub-noise'
import { createAudioManager, synthBuffer } from '@ld/game'
import { ONE_SHOTS, samplesOf, THUDS } from './one-shots'
import { startPubNoise } from './pub-noise'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone's silent switch turns off, and it stops while the app is away.
 */
let context: AudioContext | null = null
let master: GainNode | null = null
let shots: AudioManager | null = null
let pub: PubNoise | null = null

let isSoundOn = true
let isCrowdOn = true
let isAway = false
/** The pub should be heard: somebody is at the oche. It may have been asked for before the sound could start. */
let isInThePub = false
let isQuiet = false

function setPub() {
  const shouldPlay = isInThePub && isSoundOn && isCrowdOn && !isAway
  if (!shouldPlay) {
    pub?.stop()
    pub = null
  }
  else if (!pub && context && master) {
    pub = startPubNoise(context, master)
    if (isQuiet)
      pub.hush(true)
  }
}

function setLoudness() {
  if (context && master)
    master.gain.setTargetAtTime(isSoundOn && !isAway ? 1 : 0, context.currentTime, 0.05)
  shots?.setSfxEnabled(isSoundOn && !isAway)
  setPub()
}

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSounds() {
  if (typeof AudioContext === 'undefined')
    return
  if (!context) {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
    const names = Object.fromEntries(ONE_SHOTS.map(name => [name, name]))
    shots = createAudioManager({ sfx: names, music: {} }, {
      context,
      loadBuffer: async (audio, name) => synthBuffer(audio, samplesOf(name as OneShot)),
    })
    void shots.preload()
    setLoudness()
  }
  if (context.state !== 'running')
    void context.resume().catch(() => undefined)
}

export function setSoundAllowed({ sound, crowd }: { sound: boolean, crowd: boolean }) {
  isSoundOn = sound
  isCrowdOn = crowd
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

let lastThud = -1

/** One of the four, and never the one before again, so it doesn't wear thin. */
export function playThud() {
  const others = THUDS.length - 1
  lastThud = lastThud < 0 ? 0 : (lastThud + 1 + Math.floor(Math.random() * others)) % THUDS.length
  playSound(THUDS[lastThud]!)
}

export function goIntoThePub() {
  isInThePub = true
  setPub()
}

export function leaveThePub() {
  isInThePub = false
  isQuiet = false
  setPub()
}

export function hushThePub(quiet: boolean) {
  if (quiet === isQuiet)
    return
  isQuiet = quiet
  pub?.hush(quiet)
}
