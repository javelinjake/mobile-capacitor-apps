import type { Sound, SoundName } from './draw'
import { clipSamples, createAudioManager, SYNTH_SAMPLE_RATE, synthBuffer } from '@ld/game'
import { game } from '../save/game'
import { ROOM, SOUNDS } from './draw'

const ROOM_NAME = 'room'
/** A sound that could not start this soon after it was asked for is dropped, not played late. */
const LATE_MS = 200

let manager: ReturnType<typeof createAudioManager> | null = null
/** Whether the screen showing now is the village hall. */
let isRoomWanted = false

function samplesOf({ seconds, draw }: Sound): Float32Array {
  const samples = new Float32Array(Math.floor(seconds * SYNTH_SAMPLE_RATE))
  draw(samples)
  return clipSamples(samples)
}

/** Made on the first tap: a web view only lets a page make sound after one. */
function player() {
  if (manager || typeof AudioContext === 'undefined')
    return manager
  const names = Object.keys(SOUNDS)
  manager = createAudioManager({
    sfx: Object.fromEntries(names.map(name => [name, name])),
    music: { [ROOM_NAME]: ROOM_NAME },
  }, {
    musicVolume: 0.3,
    loadBuffer: (context, name) => Promise.resolve(synthBuffer(context, samplesOf(name === ROOM_NAME ? ROOM : SOUNDS[name as SoundName]))),
  })
  return manager
}

function isSoundOn(): boolean {
  return game.getView().save.settings.sound
}

/** A sheet of paper, the stamp, a doormat, or one of the regulars, if Sound is on. */
export function playSound(name: SoundName) {
  if (!isSoundOn())
    return
  const audio = player()
  if (!audio)
    return
  const asked = performance.now()
  void audio.unlock()
    .then(() => performance.now() - asked < LATE_MS ? audio.playSfx(name) : undefined)
    .catch(() => {})
}

async function playRoom() {
  const audio = player()
  if (!audio)
    return
  await audio.unlock()
  if (isRoomWanted && isSoundOn())
    await audio.playMusic(ROOM_NAME)
}

/**
 * The village hall, for as long as a meeting is on screen. A browser only allows sound after a tap, so with nothing
 * played yet it waits for the first one. Returns the way to stop it.
 */
export function startRoom(): () => void {
  isRoomWanted = true
  const begin = () => void playRoom().catch(() => {})
  if (manager)
    begin()
  else
    window.addEventListener('pointerdown', begin, { once: true })

  return () => {
    isRoomWanted = false
    window.removeEventListener('pointerdown', begin)
    manager?.stopMusic()
  }
}

/** The app went to the background, or came back. */
export function hushSounds(isHushed: boolean) {
  manager?.setHidden(isHushed)
}
