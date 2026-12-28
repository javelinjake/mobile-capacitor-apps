import type { Direction } from '@ld/little-fixing-core'

/**
 * The directions being held down, whichever way you walk: an arrow, a joystick or a key each hold one under their own
 * name. The newest wins, and letting go of it falls back to one that is still down.
 */
export function createThumbs() {
  const held = new Map<string, Direction>()
  /** A press too quick to be seen between two frames still walks one tile. */
  let flick: Direction | null = null
  const now = () => [...held.values()].at(-1) ?? flick

  return {
    hold(who: string, direction: Direction | null) {
      if (held.get(who) === direction)
        return
      held.delete(who)
      if (!direction)
        return
      held.set(who, direction)
      flick = direction
    },

    /** Lets go of everything: the phone was turned, the style changed, or the app went away. */
    letGo() {
      held.clear()
      flick = null
    },

    /** Forgets a quick press, but not a button still down. */
    forgetFlick() {
      flick = null
    },

    /** The way you are steering, or null. */
    now,

    /** The way to walk now, or null to stand still. Taking it uses up a flick. */
    next(): Direction | null {
      const direction = now()
      flick = null
      return direction
    },
  }
}

export type Thumbs = ReturnType<typeof createThumbs>
