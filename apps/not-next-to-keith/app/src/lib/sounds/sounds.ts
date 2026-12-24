import type { SoundName } from './draw'
import { clipSamples, createAudioManager, SYNTH_SAMPLE_RATE, synthBuffer } from '@ld/game'
import { steadyNow } from '../clock'
import { game } from '../save/game'
import { SOUNDS } from './draw'
import { drawPiano, PIANO_SECONDS } from './piano'

const PIANO_NAME = 'piano'
/** A sound that could not start this soon after it was asked for is dropped, not played late. */
const LATE_MS = 200

let manager: ReturnType<typeof createAudioManager> | null = null
/** Whether the screen showing now is the one with the piano. */
let isPianoWanted = false

async function drawSound(name: string): Promise<Float32Array> {
  if (name === PIANO_NAME) {
    const samples = new Float32Array(Math.floor(PIANO_SECONDS * SYNTH_SAMPLE_RATE))
    await drawPiano(samples)
    return samples
  }
  const { seconds, draw } = SOUNDS[name as SoundName]
  const samples = new Float32Array(Math.floor(seconds * SYNTH_SAMPLE_RATE))
  draw(samples, SYNTH_SAMPLE_RATE)
  return samples
}

/** Made on the first tap: a web view only lets a page make sound after one. */
function player() {
  if (manager || typeof AudioContext === 'undefined')
    return manager
  const names = Object.keys(SOUNDS)
  manager = createAudioManager({
    sfx: Object.fromEntries(names.map(name => [name, name])),
    music: { [PIANO_NAME]: PIANO_NAME },
  }, {
    musicVolume: 0.22,
    loadBuffer: async (context, name) => synthBuffer(context, clipSamples(await drawSound(name))),
  })
  void manager.preload().catch(() => {})
  return manager
}

function isSoundOn(): boolean {
  return game.getView().save.settings.sound
}

/** Chair legs, a tapped glass, a cough or a cheer, if Sound is on. */
export function playSound(name: SoundName) {
  if (!isSoundOn())
    return
  const audio = player()
  if (!audio)
    return
  const asked = steadyNow()
  void audio.unlock()
    .then(() => steadyNow() - asked < LATE_MS ? audio.playSfx(name) : undefined)
    .catch(() => {})
}

async function playPiano() {
  const audio = player()
  if (!audio)
    return
  await audio.unlock()
  if (isPianoWanted)
    await audio.playMusic(PIANO_NAME)
}

/**
 * The pub piano, for the home screen. A browser only allows sound after a tap, so with nothing played yet it waits for
 * the first one. Returns the way to stop it.
 */
export function startPiano(): () => void {
  isPianoWanted = isSoundOn()
  const begin = () => void playPiano().catch(() => {})
  if (isPianoWanted && manager)
    begin()
  else if (isPianoWanted)
    window.addEventListener('pointerdown', begin, { once: true })

  return () => {
    isPianoWanted = false
    window.removeEventListener('pointerdown', begin)
    manager?.stopMusic()
  }
}

/** The app went to the background, or came back. */
export function hushSounds(hushed: boolean) {
  manager?.setHidden(hushed)
}
