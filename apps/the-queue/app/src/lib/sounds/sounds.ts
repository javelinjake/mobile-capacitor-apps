import type { AudioManager } from '@ld/game'
import type { Step } from '@ld/the-queue-core'
import type { Sound } from './stand-ins'
import type { Listening } from './what-plays'
import { createAudioManager, synthBuffer } from '@ld/game'
import { game } from '@/lib/game/game'
import { samplesOf, SOUNDS } from './stand-ins'
import { listen, loudness, startListening } from './what-plays'

/** Recordings, once there are some: `stamp: stampRecording`, from `import stampRecording from '@/assets/sounds/stamp.m4a'`. */
const RECORDINGS: Partial<Record<Sound, string>> = {}

const EVERY = 0.2
/** The most any of the background is, against the stamp. */
const BACKGROUND = 0.55

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. A phone's silent
 * switch turns it all off, and it stops while the app's away.
 */
let audio: { context: AudioContext, manager: AudioManager } | null = null
let listening: Listening | null = null
let step: { name: Step, seconds: number } = { name: 'start', seconds: 0 }

async function load(context: AudioContext, sound: string): Promise<AudioBuffer> {
  const recording = RECORDINGS[sound as Sound]
  if (!recording)
    return synthBuffer(context, samplesOf(sound as Sound))
  return context.decodeAudioData(await (await fetch(recording)).arrayBuffer())
}

/** On every press: the first one starts the sound, and later ones wake it up after a phone call. */
function wake() {
  if (typeof AudioContext === 'undefined')
    return
  if (!audio) {
    const context = new AudioContext()
    const manager = createAudioManager({ sfx: Object.fromEntries(SOUNDS.map(sound => [sound, sound])), music: {} }, { context, loadBuffer: load, sfxVolume: 1 })
    audio = { context, manager }
    void manager.preload().catch(() => undefined)
  }
  if (audio.context.state !== 'running')
    void audio.context.resume().catch(() => undefined)
}

function play(sound: Sound, volume: number) {
  if (game.getView().save.settings.sound)
    void audio?.manager.playSfx(sound, volume).catch(() => undefined)
}

function tick() {
  const { save } = game.getView()
  step = step.name === save.step ? { ...step, seconds: step.seconds + EVERY } : { name: save.step, seconds: 0 }
  if (!audio)
    return
  const volume = loudness(save.step, save.queue.place, step.seconds)
  audio.manager.setSfxEnabled(save.settings.sound)
  // The stamp isn't part of the queue, and is as loud as the phone is.
  audio.manager.setSfxVolume(save.step === 'stamp' || save.step === 'ticket' ? 1 : volume * BACKGROUND)
  if (volume === 0 || !save.settings.sound) {
    listening = null
    return
  }
  listening ??= startListening(save.queue.people, Math.random)
  const { after, plays } = listen(listening, save.queue, EVERY, Math.random)
  listening = after
  plays.forEach(sound => play(sound, 1))
}

/** She stamps it. */
export function playStamp() {
  audio?.manager.setSfxVolume(1)
  play('stamp', 1)
}

/** Listens to the queue until it's told to stop, which is when the app goes away. */
export function startSounds(): () => void {
  document.addEventListener('pointerdown', wake, { capture: true })
  const timer = setInterval(tick, EVERY * 1000)
  return () => {
    clearInterval(timer)
    document.removeEventListener('pointerdown', wake, { capture: true })
    void audio?.context.suspend().catch(() => undefined)
  }
}
