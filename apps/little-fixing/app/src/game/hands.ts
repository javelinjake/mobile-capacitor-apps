import type { Outcome, Tile, Village } from '@ld/little-fixing-core'
import type { CableCar } from './cable-car'
import type { Cast } from './cast'
import type { Crossing } from './crossing'
import type { StallKeeper } from './evening'
import type { Fade } from './fade'
import type { InFront } from './in-front'
import type { Now } from './now'
import type { AppPage, Pages } from './pages'
import type { Talk } from './talk'
import type { Thumbs } from './thumbs'
import type { Walker } from './walker'
import { bigDayLeft, isOpenGround, press, questLeft, walkTo } from '@ld/little-fixing-core'

interface Around {
  village: Village
  now: Now
  roll: () => number
  thumbs: Thumbs
  walker: Walker
  cast: Cast
  pages: Pages
  fade: Fade
  talk: Talk
  stall: StallKeeper
  crossing: Crossing
  cableCar: CableCar
  inFront: InFront
  apply: (outcome: Outcome) => void
  playDue: () => boolean
}

/** What you press: A for whatever is in front of you, B to close things, and a tap to walk somewhere. */
export function createHands({ village, now, roll, thumbs, walker, cast, pages, fade, talk, stall, crossing, cableCar, inFront, apply, playDue }: Around) {
  /** The tile you last tapped. */
  let heading: Tile | null = null

  /** True when it did something here. False leaves a page's own main button to do it. */
  function pressA(): boolean {
    if (fade.isOn || talk.isWaiting)
      return true
    if (talk.isOn) {
      talk.next()
      return true
    }
    if (pages.top)
      return false
    if (now.isSitting) {
      now.isSitting = false
      return true
    }
    if (walker.isMoving) {
      now.wantsPress = true
      return true
    }
    // Half way over a pond, or up a mountain, there is nothing to press.
    if (crossing.isOn || cableCar.isOn)
      return true
    const target = inFront.towards(walker.facing)
    if (target)
      apply(stall.beforeBed(press(village, now.save, target, roll(), cast.actors)))
    return true
  }

  /** Nothing else is going on: you can walk, and A does what you are facing. */
  const isFree = () => !talk.isOn && !talk.isWaiting && !pages.top && !now.isSitting && !fade.isOn && !crossing.isOn && !cableCar.isOn

  /** Somebody you tap waits for you. Anybody else on the move will be out of the way by the time you get there. */
  function headFor(tile: Tile) {
    cast.waitFor(cast.on(tile))
    heading = tile
    walker.follow(walkTo(now.room, now.save, walker.at, tile, cast.standing))
  }

  /** Backing out of being asked a favour is a "Not now", said out loud, whichever button did it. Backing out of a big day is wandering off. */
  function leftPage(page: AppPage | null) {
    if (page?.kind === 'quest')
      apply(questLeft(village, now.save, page.quest))
    else if (page?.kind === 'big-day')
      apply(bigDayLeft(village, now.save, page.day))
    else if (page?.kind === 'hello')
      playDue()
    else
      inFront.look()
  }

  return {
    pressA,

    get isFree() { return isFree() },

    /** While someone talks it moves the talk on. A player can ask for a tap on open ground to go nowhere. */
    tap(tile: Tile, tapsGround: boolean) {
      if (talk.isOn || now.isSitting)
        pressA()
      else if (cableCar.isOn)
        cableCar.tapped(tile)
      else if (isFree() && (tapsGround || !isOpenGround(now.room, now.save, tile, cast.people)))
        headFor(tile)
    },

    /** Somebody has stopped in the way: another way to the tile you tapped. */
    goRound: () => heading && walkTo(now.room, now.save, walker.at, heading, cast.standing),

    /** You have come to a stop on a tile, or turned. An A from on the way there counts now. */
    arrived() {
      const wanted = now.wantsPress
      now.wantsPress = false
      inFront.look()
      if (playDue() || !wanted)
        return
      // Along to the printer, up, A, all before the step is over: the turn comes first, as you pressed them.
      const steering = thumbs.now()
      if (steering && inFront.towards(steering)) {
        walker.face(steering)
        inFront.look()
      }
      if (inFront.towards(walker.facing)) {
        walker.stopFollowing()
        pressA()
      }
    },

    /** Closes whatever is on top. False when nothing is open, or what is open is not for backing out of. */
    closeTop(): boolean {
      const { top } = pages
      if (talk.isOn)
        talk.stop()
      else if (pages.back())
        leftPage(top)
      else if (now.isSitting)
        now.isSitting = false
      else
        return false
      return true
    },
  }
}
