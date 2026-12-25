import type { Room, Save, Tile } from '@ld/little-fixing-core'

/** Where you cannot see the whole room, a scene waits until the person it starts with is this many tiles away: well inside the little screen. */
const EARSHOT = 4
/** The works is as big as a street. In anything this wide or less, whoever it is can be seen from the door. */
const SMALL = 17
export const isInEarshot = (room: Room, them: Tile, you: Tile) => (!room.outside && room.width <= SMALL) || Math.max(Math.abs(them.x - you.x), Math.abs(them.y - you.y)) <= EARSHOT

/** Works it out once for each save, however many times a frame it is asked. */
export function lately<Value>(work: (save: Save) => Value): (save: Save) => Value {
  let known: { save: Save, value: Value } | null = null
  return (save) => {
    if (known?.save !== save)
      known = { save, value: work(save) }
    return known.value
  }
}

/**
 * A print for somebody who asked has come off since. The copies you sell come and go all day without a word. Somebody may
 * have started the next one already, so it is the job that is looked at, and not whether the printer is idle.
 */
export function isYoursDone(before: Save, after: Save): boolean {
  return before.printers.some(({ job }, index) => {
    const now = after.printers[index]?.job
    return job && !job.for && (!now || now.left > job.left)
  })
}
