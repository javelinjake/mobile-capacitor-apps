import type { AreaId, RoomId } from '@ld/little-fixing-core'
import type { Tune } from './notes'
import type { TunePlayer } from './tune-player'
import { ENDING } from './ending'
import { FAIR_ORGAN, MISSING_KEYS, MUSIC_BOX } from './melody'
import { TUNES } from './tunes'
import { BANDSTAND } from './tunes/bandstand'

/** Whose tune it is: a place’s own, or the band’s while they are at the end of the pier. */
type Players = AreaId | 'bandstand'
const tuneOf = (whose: Players) => whose === 'bandstand' ? BANDSTAND : TUNES[whose]

/** Something that plays once, in the village rather than under it. */
export type Piece = 'music-box' | 'organ-broken' | 'organ' | 'ending'

const PIECES: Record<Piece, { tune: Tune, missing?: readonly number[] }> = {
  'music-box': { tune: MUSIC_BOX },
  'organ-broken': { tune: FAIR_ORGAN, missing: MISSING_KEYS },
  'organ': { tune: FAIR_ORGAN },
  'ending': { tune: ENDING },
}

/** Seconds of nothing after a piece, before the place starts up again. */
const QUIET_AFTER = 5

/** Decides which tune is on: the place you are in, unless something in it is playing a tune of its own. */
export function createJukebox(player: TunePlayer) {
  let room: RoomId | null = null
  let whose: Players | null = null
  let piece: Piece | null = null
  let isOn = true
  /** Whose tune is on, and how far through each had got, so going back somewhere does not start it again. */
  let playing: Players | null = null
  const reached = new Map<Players, number>()

  function stop(seconds?: number) {
    const bar = player.stop(seconds)
    if (playing)
      reached.set(playing, bar)
    playing = null
  }

  function playPlace(after = 0) {
    if (!isOn || piece || whose === playing)
      return
    stop()
    if (!whose)
      return
    playing = whose
    const bar = reached.get(whose) ?? 0
    // Lines come in twos, so it is picked up at the start of one.
    player.play(tuneOf(whose), { isLooping: true, from: bar - bar % 2, after })
  }

  return {
    show(nextRoom: RoomId, next: Players) {
      // The ending goes with you. The organ and the music box stay where they are.
      if (piece !== 'ending' && nextRoom !== room)
        piece = null
      room = nextRoom
      whose = next
      playPlace()
    },
    playOnce(name: Piece) {
      if (!isOn)
        return
      stop()
      piece = name
      const { tune, missing } = PIECES[name]
      player.play(tune, {
        missing,
        after: 0.4,
        onEnd() {
          piece = null
          playPlace(QUIET_AFTER)
        },
      })
    },
    setOn(value: boolean) {
      if (value === isOn)
        return
      isOn = value
      piece = null
      if (isOn)
        playPlace()
      else
        stop(0.3)
    },
  }
}
