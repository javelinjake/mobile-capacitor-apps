import type { Direction, Target, Village } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Now } from './now'
import type { Walker } from './walker'
import type { Way } from './way'
import { acrossFrom, ahead, labelFor, targetFrom } from '@ld/little-fixing-core'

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

  /** What there is to press that way: on the next tile, or somebody over a counter. Whoever you tapped comes first. */
  function towards(direction: Direction): Target | null {
    return targetFrom(now.room, now.save, walker.at, direction, cast.people, cast.waitingFor)
  }

  /** Right in front of you, over the counter, or anywhere behind the one you could buy something at. */
  function whoIsThere() {
    const { x, y } = ahead(walker.at, walker.facing)
    const target = towards(walker.facing)
    const seller = target && 'thing' in target && target.thing.use.kind === 'counter' ? target.thing.use.seller : null
    return cast.people.find(({ who: them, at }) => (at.x === x && at.y === y) || them === seller)?.who ?? acrossFrom(now.room, walker.at, walker.facing, cast.people)
  }

  function look() {
    const target = towards(walker.facing)
    hint = target ? labelFor(village, now.save, target, cast.people) : null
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
