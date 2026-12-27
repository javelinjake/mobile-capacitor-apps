import type { RoomId } from '@ld/little-fixing-core'
import type { Tune } from './notes'
import type { TunePlayer } from './tune-player'
import { ENDING } from './ending'
import { FAIR_ORGAN, MISSING_KEYS, MUSIC_BOX } from './melody'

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
  let own: Tune | null = null
  let piece: Piece | null = null
  let isOn = true
  /** Which tune is on, and how far through each had got, so going back somewhere does not start it again. */
  let playing: Tune | null = null
  const reached = new Map<Tune, number>()

  function stop(seconds?: number) {
    const bar = player.stop(seconds)
    if (playing)
      reached.set(playing, bar)
    playing = null
  }

  function playPlace(after = 0) {
    if (!isOn || piece || own === playing)
      return
    stop()
    if (!own)
      return
    playing = own
    const bar = reached.get(own) ?? 0
    // Lines come in twos, so it is picked up at the start of one.
    player.play(own, { isLooping: true, from: bar - bar % 2, after })
  }

  return {
    show(nextRoom: RoomId, next: Tune) {
      // The ending goes with you. The organ and the music box stay where they are.
      if (piece !== 'ending' && nextRoom !== room)
        piece = null
      room = nextRoom
      own = next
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
