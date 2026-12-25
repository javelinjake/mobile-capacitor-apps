import type { Goal, Neighbour, RoomId, Save, Tile, Village } from '@ld/little-fixing-core'
import { trail } from '@ld/little-fixing-core'

/** The way to whatever is next, worked out again only when you, somebody else or the way itself has moved. */
export function createFootprints(village: Village) {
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
