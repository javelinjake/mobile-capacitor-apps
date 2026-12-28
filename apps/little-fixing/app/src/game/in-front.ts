import type { Direction, Target, Village } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Now } from './now'
import type { Walker } from './walker'
import type { Way } from './way'
import { ahead, labelFor, targetOn } from '@ld/little-fixing-core'

interface Around {
  village: Village
  now: Now
  walker: Walker
  cast: Cast
  way: Way
}

/** What there is in front of you to press A on, and the words for it. */
export function createInFront({ village, now, walker, cast, way }: Around) {
  let hint: string | null = null
  /** Whoever was in front of you when it was last looked at. */
  let who: string | null = null

  /** What there is to press on the next tile that way. */
  function towards(direction: Direction): Target | null {
    return targetOn(now.room, now.save, ahead(walker.at, direction), cast.people)
  }

  function whoIsThere() {
    const { x, y } = ahead(walker.at, walker.facing)
    return cast.people.find(({ at }) => at.x === x && at.y === y)?.who ?? null
  }

  function look() {
    const target = towards(walker.facing)
    hint = target ? labelFor(village, now.save, target) : null
    who = whoIsThere()
    way.look(now.save, now.room.id)
  }

  return {
    towards,
    /** What A will do. Nothing when there is nothing there. */
    get hint() { return hint },
    /** Looks again, and says where to go next: something has changed. */
    look,
    /** Every frame. People walk off, or up to you, between one village minute and the next. */
    keepUp() {
      if (!walker.isMoving && whoIsThere() !== who)
        look()
    },
  }
}

export type InFront = ReturnType<typeof createInFront>
