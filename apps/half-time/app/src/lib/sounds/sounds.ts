import type { AudioManager } from '@ld/game'
import type { Day, Grid } from '@ld/half-time-core'
import type { Hum } from './hum'
import type { Voice } from './noise'
import type { OneShot } from './one-shots'
import { createAudioManager, synthBuffer } from '@ld/game'
import { startHum } from './hum'
import { crowd, kettles } from './levels'
import { hiss, startHiss } from './noise'
import { ONE_SHOTS, samplesOf } from './one-shots'

/**
 * Every sound in the game. Nothing is heard until the first press, which is when a phone allows it. It is all web audio,
 * which a phone’s silent switch turns off, and it stops while the app is away.
 */
interface Evening { hum: Hum, oneKettle: Voice, hundreds: Voice, crowd: Voice }

let context: AudioContext | null = null
let master: GainNode | null = null
let shots: AudioManager | null = null
let evening: Evening | null = null
let isAllowed = true
let isAway = false

function setLoudness() {
  if (context && master)
    master.gain.setTargetAtTime(isAllowed && !isAway ? 1 : 0, context.currentTime, 0.05)
  shots?.setSfxEnabled(isAllowed && !isAway)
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

/** The hum, and what goes on over it. Nothing happens if the sound has not been woken up. */
export function startEvening() {
  if (evening || !context || !master)
    return
  evening = {
    hum: startHum(context, master),
    oneKettle: startHiss(context, master, hiss(context, 3), { from: 700, to: 2200, loudest: 0.22 }),
    hundreds: startHiss(context, master, hiss(context, 11), { from: 1800, to: 7000, loudest: 0.3 }),
    crowd: startHiss(context, master, hiss(context, 29), { from: 250, to: 900, loudest: 0.16 }),
  }
}

export function followEvening(day: Day, grid: Grid) {
  if (!evening)
    return
  evening.hum.follow(grid.hertz)
  const { one, hundreds } = kettles(day, grid.second)
  evening.oneKettle.setLevel(one)
  evening.hundreds.setLevel(hundreds)
  evening.crowd.setLevel(crowd(day, grid.second))
}

export function cutHum() {
  evening?.hum.cut()
}

export function stopEvening() {
  if (!evening)
    return
  evening.hum.stop()
  evening.oneKettle.stop()
  evening.hundreds.stop()
  evening.crowd.stop()
  evening = null
}
