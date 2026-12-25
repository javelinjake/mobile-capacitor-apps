import type { AudioManager } from '@ld/game'
import type { OneShot } from './one-shots'
import { createAudioManager, synthBuffer } from '@ld/game'
import { ONE_SHOTS, samplesOf } from './one-shots'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone’s silent switch turns off, and it stops while the app is away.
 */
let shots: AudioManager | null = null
let context: AudioContext | null = null
let isAllowed = true
let isAway = false

function setLoudness() {
  shots?.setSfxEnabled(isAllowed && !isAway)
}

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSounds() {
  if (typeof AudioContext === 'undefined')
    return
  if (!context) {
    // The least delay the phone can manage: a click has to land with the nut, not after it.
    context = new AudioContext({ latencyHint: 'interactive' })
    shots = createAudioManager({ sfx: Object.fromEntries(ONE_SHOTS.map(name => [name, name])), music: {} }, {
      context,
      loadBuffer: async (audio, name) => synthBuffer(audio, samplesOf(name as OneShot)),
    })
    // Made now, so the first stop has every one of them ready.
    void shots.preload()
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
