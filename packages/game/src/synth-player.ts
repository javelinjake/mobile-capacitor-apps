import type { AudioManagerOptions } from './audio'
import { createAudioManager } from './audio'
import { clipSamples, SYNTH_SAMPLE_RATE, synthBuffer } from './synth'

/** A sound drawn into an array of samples by arithmetic. */
export interface SynthSound {
  seconds: number
  draw: (samples: Float32Array) => void
}

export interface SynthPlayerOptions<Name extends string, Music extends string> {
  sounds: Readonly<Record<Name, SynthSound>>
  /** Loops, one at a time, on a channel of their own. Each must join up with its own start. */
  music?: Readonly<Record<Music, SynthSound>>
  /** Whether the player wants to hear anything: read each time, so a switch in Settings works at once. */
  soundOn: () => boolean
  musicOn?: () => boolean
  /** A steady clock in milliseconds. */
  now: () => number
  /** Replaced in tests, and for volumes. */
  audio?: AudioManagerOptions
}

/** A sound that could not start within this long is dropped: played late, a run of taps would come out as a burst. */
const LATE_MS = 150

/**
 * Plays a game's made-up sounds. Audio is made on the first sound asked for, which is a touch: a web view only lets a page
 * make sound after one. Every sound also wakes audio the phone has put to sleep. Nothing here ever throws.
 */
export function createSynthPlayer<Name extends string, Music extends string = never>(options: SynthPlayerOptions<Name, Music>) {
  const { sounds, soundOn, musicOn = soundOn, now } = options
  const music = (options.music ?? {}) as Record<string, SynthSound>
  let manager: ReturnType<typeof createAudioManager> | null = null
  let wanted: Music | null = null

  function audio() {
    if (!manager && (options.audio?.context || typeof AudioContext !== 'undefined')) {
      const names = (list: object) => Object.fromEntries(Object.keys(list).map(name => [name, name]))
      manager = createAudioManager({ sfx: names(sounds), music: names(music) }, {
        loadBuffer: async (context, name) => {
          const { seconds, draw } = (sounds as Record<string, SynthSound>)[name] ?? music[name]!
          const samples = new Float32Array(Math.floor(seconds * SYNTH_SAMPLE_RATE))
          draw(samples)
          return synthBuffer(context, clipSamples(samples))
        },
        ...options.audio,
      })
      void manager.preload().catch(() => {})
    }
    return manager
  }

  function follow() {
    if (!manager)
      return
    if (wanted && musicOn())
      void manager.playMusic(wanted).catch(() => {})
    else
      manager.stopMusic()
  }

  return {
    /** `volume` is 0 to 1. */
    play(name: Name, volume = 1) {
      if (!soundOn())
        return
      const player = audio()
      if (!player)
        return
      const asked = now()
      void player.unlock().then(() => {
        follow()
        return now() - asked < LATE_MS ? player.playSfx(name, volume) : undefined
      }).catch(() => {})
    },
    /** The loop to play from now on, or null for none. It starts once audio has been woken by a touch. */
    music(name: Music | null) {
      if (wanted === name)
        return
      wanted = name
      follow()
    },
    /** Call from a touch that makes no sound of its own, and after a switch in Settings changes. */
    wake() {
      if (!soundOn() && !musicOn())
        return follow()
      void audio()?.unlock().then(follow).catch(() => {})
    },
    setMusicVolume: (level: number) => manager?.setMusicVolume(level),
    /** Music goes quiet while the app is in the background. */
    setHidden: (hidden: boolean) => manager?.setHidden(hidden),
  }
}

export type SynthPlayer<Name extends string, Music extends string = never> = ReturnType<typeof createSynthPlayer<Name, Music>>
