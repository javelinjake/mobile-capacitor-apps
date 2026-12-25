import type { AudioManager } from '@ld/game'
import type { OneShot } from './one-shots'
import { createAudioManager, synthBuffer } from '@ld/game'
import { ONE_SHOTS, samplesOf } from './one-shots'

/**
 * Blips, glugs and a yawn. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone's silent switch turns off.
 */
let context: AudioContext | null = null
let shots: AudioManager | null = null
let isAllowed = true
let isAway = false

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSounds() {
  if (typeof AudioContext === 'undefined')
    return
  if (!context) {
    context = new AudioContext()
    shots = createAudioManager({ sfx: Object.fromEntries(ONE_SHOTS.map(name => [name, name])), music: {} }, {
      context,
      loadBuffer: async (audio, name) => synthBuffer(audio, samplesOf(name as OneShot)),
    })
    void shots.preload()
    shots.setSfxEnabled(isAllowed && !isAway)
  }
  if (context.state !== 'running')
    void context.resume().catch(() => undefined)
}

export function setSoundAllowed(allowed: boolean) {
  isAllowed = allowed
  shots?.setSfxEnabled(isAllowed && !isAway)
}

/** The app has been left, or come back to. */
export function setSoundsAway(away: boolean) {
  isAway = away
  shots?.setSfxEnabled(isAllowed && !isAway)
}

export function playSound(sound: OneShot) {
  void shots?.playSfx(sound).catch(() => undefined)
}

/** The next of the three bubbles, so that tapping him again and again is a little tune. */
let bubble = 0
export function playBlip() {
  bubble = bubble % 3 + 1
  playSound(`blip-${bubble as 1 | 2 | 3}`)
}
