import type { Line, Outcome, RoomId, Standing, Village } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Now } from './now'
import type { Pages } from './pages'
import type { Talk } from './talk'
import type { Walker } from './walker'
import type { Way } from './way'
import { playScene, sceneIn, starOf } from '@ld/little-fixing-core'
import { isInEarshot } from './noticing'
import { CLICK_PAUSE } from './speeds'

interface Around {
  village: Village
  now: Now
  walker: Walker
  cast: Cast
  pages: Pages
  talk: Talk
  way: Way
  look: () => void
  onFit: (part: string) => void
  /** Off over the water, to this way in. */
  cross: (to: string) => void
  isCrossing: () => boolean
  /** Through the dark to somewhere else, with this happening on the way. */
  walkTo: (to: RoomId, place: Standing, halfway: () => void) => void
}

/** What comes of what you do: the save after it, what is said about it, and the page it leads to. */
export function createHappening({ village, now, walker, cast, pages, talk, way, look, onFit, cross, isCrossing, walkTo }: Around) {
  let fitted = { part: null as string | null, since: Number.POSITIVE_INFINITY }

  /** Someone speaks. Whatever else was going on stops. */
  function say(says: Line[], then: (() => void) | null = null) {
    walker.stopFollowing()
    talk.say(says, then)
  }

  function apply(outcome: Outcome) {
    now.save = outcome.save
    const { then, crosses } = outcome
    const finish = crosses
      ? () => cross(crosses)
      : then === 'sit'
        ? () => { now.isSitting = true }
        : then ? () => pages.open(then) : null
    if (outcome.to) {
      // What there is to say is said when you get there, and not before.
      walkTo(outcome.to.room, outcome.to, () => say(outcome.says, finish))
    }
    else if (outcome.fitted) {
      fitted = { part: outcome.fitted, since: 0 }
      walker.stopFollowing()
      talk.sayAfter(CLICK_PAUSE, outcome.says, finish)
      way.fitted(outcome.fitted)
      onFit(outcome.fitted)
    }
    else {
      say(outcome.says, finish)
    }
    look()
  }

  return {
    say,
    apply,

    /** Something happens in this room, once whoever it starts with is here and near enough. True when it has just begun. */
    playDue(): boolean {
      if (talk.isOn || talk.isWaiting || pages.top || isCrossing())
        return false
      const scene = sceneIn(village, now.save, now.room.id)
      if (!scene)
        return false
      const star = cast.actors.find(({ who }) => who === starOf(scene))
      if (!star)
        cast.send(now.save, walker.at)
      // Nor does it start with half of them still on the stairs.
      if (!star || !isInEarshot(now.room, star.at, walker.at) || scene.cast?.some(cast.isComing))
        return false
      apply(playScene(village, now.save, scene))
      return true
    },

    /** The part that last went in, and the seconds since. */
    get fitted() { return fitted },
    advance(seconds: number) {
      fitted.since += seconds
    },
  }
}
