import type { AudioManager, SfxShape } from '@ld/game'
import type { Field, Flock } from '@ld/thatll-do-core'
import type { Call } from './calls'
import { createAudioManager, synthBuffer } from '@ld/game'
import { CALLS, patterSamples, samplesOf } from './calls'
import { bleatIn, patterOf } from './hear'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone’s silent switch turns off, and it stops while the app is away.
 */
let manager: AudioManager | null = null
let isAllowed = true
let isAway = false
let isInField = false

const PATTER = 'patter'
const PATTER_LOUDEST = 0.5

function settle() {
  manager?.setSfxEnabled(isAllowed && !isAway)
  manager?.setMusicEnabled(isAllowed)
  manager?.setHidden(isAway)
}

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSounds() {
  if (typeof AudioContext === 'undefined')
    return
  if (!manager) {
    manager = createAudioManager({ sfx: Object.fromEntries(CALLS.map(call => [call, call])), music: { [PATTER]: PATTER } }, {
      loadBuffer: async (context, name) => synthBuffer(context, name === PATTER ? patterSamples() : samplesOf(name as Call)),
      musicVolume: 0,
    })
    settle()
    void manager.preload()
  }
  void manager.unlock().catch(() => undefined)
  if (isInField)
    void manager.playMusic(PATTER)
}

export function setSoundAllowed(allowed: boolean) {
  isAllowed = allowed
  settle()
}

/** The app has been left, or come back to. */
export function setSoundsAway(away: boolean) {
  isAway = away
  settle()
}

export function playSound(call: Call, loudness = 1, shape?: SfxShape) {
  void manager?.playSfx(call, loudness, shape).catch(() => undefined)
}

/** Into a field, or out of one. Their feet are only heard in it. */
export function setInField(inField: boolean) {
  isInField = inField
  if (inField)
    void manager?.playMusic(PATTER)
  else
    manager?.stopMusic()
}

/** Somebody bleats, or nobody does, and the feet get louder or quieter. Call it a few times a second. */
export function hearFlock(flock: Flock, field: Field, seconds: number, random: () => number) {
  manager?.setMusicVolume(patterOf(flock) * PATTER_LOUDEST)
  const bleat = bleatIn(flock, field, seconds, random)
  if (bleat)
    playSound(bleat.call, bleat.loudness, { pan: bleat.pan, rate: bleat.rate })
}

/** Everybody stands still, or the field is paused. */
export function hushFlock() {
  manager?.setMusicVolume(0)
}
