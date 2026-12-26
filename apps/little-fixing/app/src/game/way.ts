import type { Goal, Neighbour, RoomId, Save, Tile, Village } from '@ld/little-fixing-core'
import { isFollowed, trail, wayOn } from '@ld/little-fixing-core'

/** The line at the bottom of the screen, the job you asked to be shown, and the footprints that lead there. */
export function createWay(village: Village, isLed: () => boolean, start: { save: Save, following: string | null }) {
  const footprints = createFootprints(village)
  let { following } = start
  let next = wayOn(village, start.save, { following, isLed: isLed(), here: null })
  return {
    get words() { return next.words },
    get following() { return following },
    look(save: Save, here: RoomId) {
      // A side quest that is over has nowhere left to lead.
      following = isFollowed(village, save, following) ? following : null
      next = wayOn(village, save, { following, isLed: isLed(), here })
    },
    follow(part: string | null) {
      following = part
    },
    /** It is in, so there is nothing left to be shown. */
    fitted(part: string) {
      if (following === part)
        following = null
    },
    /** The next few steps, from where you are. */
    footprints: (save: Save, here: { room: RoomId, at: Tile }, people: readonly Neighbour[]) => footprints(save, here, next.to, people),
  }
}

/** Worked out again only when you, somebody else or the way itself has moved. */
function createFootprints(village: Village) {
  let known = ''
  let tiles: Tile[] = []
  return (save: Save, here: { room: RoomId, at: Tile }, goal: Goal | null, people: readonly Neighbour[]): readonly Tile[] => {
    const wanted = goal
      ? [here.room, here.at.x, here.at.y, JSON.stringify(goal), save.open.length, Object.keys(save.fitted).length, ...people.map(({ at }) => `${at.x},${at.y}`)].join(' ')
      : ''
    if (wanted !== known) {
      known = wanted
      tiles = goal ? trail(village, save, here, goal, people) : []
    }
    return tiles
  }
}

export type Way = ReturnType<typeof createWay>
