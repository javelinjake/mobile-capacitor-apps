import type { LineId, PersonId } from '@ld/flea-market-core'
import type { AudioManager } from '@ld/game'
import type { Part } from './music'
import type { OneShot } from './one-shots'
import { JOBS } from '@ld/flea-market-core'
import { createAudioManager, synthBuffer } from '@ld/game'
import { mumble } from './mumbles'
import { JOINS_AT, partOf, PARTS } from './music'
import { ONE_SHOTS, samplesOf } from './one-shots'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone's silent switch turns off, and it stops while the app is away.
 */
let context: AudioContext | null = null
let shots: AudioManager | null = null
let talking: AudioBufferSourceNode | null = null
let band: { output: GainNode, parts: Partial<Record<Part, GainNode>> } | null = null

let allowed = { voices: true, sounds: true, music: true }
let isAway = false
let jobsDone = 0

const QUIETEST = 0.16
const LOUDEST = 0.34
const VOICE = 0.5

/** Louder with every job, and with whoever has joined in by now. */
function setBand() {
  if (!context || !band)
    return
  const now = context.currentTime
  const loudness = allowed.music && !isAway ? QUIETEST + (LOUDEST - QUIETEST) * jobsDone / JOBS.length : 0
  band.output.gain.setTargetAtTime(loudness, now, 0.4)
  for (const part of PARTS)
    band.parts[part]?.gain.setTargetAtTime(jobsDone >= JOINS_AT[part] ? 1 : 0, now, 1.5)
}

function setLoudness() {
  shots?.setSfxEnabled(allowed.sounds && !isAway)
  if (!allowed.voices || isAway)
    talking?.stop()
  setBand()
}

/** Makes the tune a part at a time, between other things, so an old phone never stops to do it. */
function startBand(audio: AudioContext) {
  const output = audio.createGain()
  output.gain.value = 0
  output.connect(audio.destination)
  band = { output, parts: {} }
  const buffers: [Part, AudioBuffer][] = []
  const waiting = [...PARTS]
  function makeOne() {
    const part = waiting.shift()
    if (part) {
      buffers.push([part, synthBuffer(audio, partOf(part))])
      setTimeout(makeOne, 60)
      return
    }
    const at = audio.currentTime + 0.1
    for (const [name, buffer] of buffers) {
      const source = audio.createBufferSource()
      const gain = audio.createGain()
      source.buffer = buffer
      source.loop = true
      gain.gain.value = 0
      source.connect(gain).connect(output)
      source.start(at)
      band!.parts[name] = gain
    }
    setBand()
  }
  setTimeout(makeOne, 400)
}

/** Call from a press. Safe to call on every one: it also wakes the sound up after a phone call. */
export function wakeSounds() {
  if (typeof AudioContext === 'undefined')
    return
  if (!context) {
    context = new AudioContext()
    const names = Object.fromEntries(ONE_SHOTS.map(name => [name, name]))
    shots = createAudioManager({ sfx: names, music: {} }, {
      context,
      loadBuffer: async (audio, name) => synthBuffer(audio, samplesOf(name as OneShot)),
    })
    void shots.preload()
    startBand(context)
    setLoudness()
  }
  if (context.state !== 'running')
    void context.resume().catch(() => undefined)
}

export function setSoundAllowed(now: typeof allowed) {
  allowed = now
  setLoudness()
}

/** The app has been left, or come back to. */
export function setSoundsAway(away: boolean) {
  isAway = away
  setLoudness()
}

/** The hall sounds fuller with every job. */
export function setHallSound(done: number) {
  jobsDone = done
  setBand()
}

export function playSound(sound: OneShot, loudness = 1) {
  void shots?.playSfx(sound, loudness).catch(() => undefined)
}

/** Something put down, picked up or got out: each line has its own noise. */
export const playThing = (line: LineId) => playSound(`put-${line}`)

/** Somebody says something. Only one person talks at a time. */
export function say(who: PersonId, words: string) {
  talking?.stop()
  talking = null
  if (!context || !allowed.voices || isAway)
    return
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = synthBuffer(context, mumble(who, words))
  gain.gain.value = VOICE
  source.connect(gain).connect(context.destination)
  source.start()
  talking = source
}
