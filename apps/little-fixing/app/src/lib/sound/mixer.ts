import type { AreaId, RoomId, Who } from '@ld/little-fixing-core'
import type { Piece } from './jukebox'
import type { Sky } from './weather'
import { createHumPlayer } from './hum-player'
import { createJukebox } from './jukebox'
import { createLinePlayer } from './line-player'
import { mouthOf, mumble } from './people'
import { createPlacePlayer } from './place-player'
import { createBand } from './play-note'
import { createTunePlayer } from './tune-player'
import { tuneFor } from './tunes'
import { BANDSTAND } from './tunes/bandstand'
import { soundUnder } from './weather'

/**
 * How loud each kind of sound is, against the click. The tests measure what comes out: the loudest moment of any tune is
 * about 12 dB under the click, and everything at once still leaves the speaker room to spare.
 */
export const LEVELS = { music: 0.1, place: 0.12, voices: 0.09, hum: 0.07, line: 0.16 } as const

export interface Settings {
  /** Everything but the music. */
  hasSound: boolean
  hasMusic: boolean
}

/** What should be heard now. Kept from the start, so it is all there when the first touch wakes the sound. */
export interface Scene {
  where: { room: RoomId, area: AreaId, sky: Sky, isBandOn?: boolean } | null
  hum: { level: number, isNearlyDone: boolean }
  settings: Settings
}

/** Everything longer than a click: the tune, the place, the printer and the people, each with its own volume. */
export function createMixer(context: BaseAudioContext, roll: () => number) {
  const bus = (level: number) => {
    const node = context.createGain()
    node.gain.value = level
    node.connect(context.destination)
    return node
  }
  const band = createBand(context)
  const player = createTunePlayer(context, band, bus(LEVELS.music))
  const jukebox = createJukebox(player)
  const place = createPlacePlayer(context, bus(LEVELS.place), roll)
  const hum = createHumPlayer(context, bus(LEVELS.hum))
  const line = createLinePlayer(context, bus(LEVELS.line))
  const voices = bus(LEVELS.voices)
  let talking: OscillatorNode[] = []

  function hush() {
    for (const note of talking)
      note.stop(context.currentTime + 0.03)
    talking = []
  }

  return {
    show({ where, hum: { level, isNearlyDone }, settings }: Scene) {
      jukebox.setOn(settings.hasMusic)
      if (where)
        jukebox.show(where.room, where.isBandOn ? BANDSTAND : tuneFor(where.area, where.sky.month))
      place.show(where && settings.hasSound ? soundUnder(where.room, where.area, where.sky) : null)
      hum.set(settings.hasSound ? level : 0, isNearlyDone, tuneFor(where?.area ?? 'home', where?.sky.month ?? 'May'))
      if (!settings.hasSound)
        hush()
    },
    layLine: line.set,
    playPiece(name: Piece) {
      jukebox.playOnce(name)
    },
    /** Whoever was talking stops, because only one person has the speech box. */
    speak(who: Who, words: string) {
      hush()
      const start = context.currentTime + 0.02
      talking = mumble(who, words).map(({ mouth, at, ...note }) => band.play(voices, mouthOf(who, mouth), { ...note, at: start + at }))
    },
    /** The audio clock has stopped, or started again: nothing is put in while it stands still. */
    hold(value: boolean) {
      player.hold(value)
      place.hold(value)
    },
  }
}

export type Mixer = ReturnType<typeof createMixer>
