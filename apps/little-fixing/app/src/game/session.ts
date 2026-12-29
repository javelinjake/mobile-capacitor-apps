import type { Direction, Outcome, RoomId, Save, Standing, Tile } from '@ld/little-fixing-core'
import type { Stall } from './evening'
import type { Kept } from './kept'
import type { Now } from './now'
import type { AppPage } from './pages'
import type { Halt, Stop } from './ride'
import type { SessionOptions } from './shown'
import { describe, isFree, leansWith, pageOver, rooms, TILES_A_SECOND, wantsYou } from '@ld/little-fixing-core'
import { createCableCar } from './cable-car'
import { createCast } from './cast'
import { createCrossing } from './crossing'
import { createDoors } from './doors'
import { createStall } from './evening'
import { createFade } from './fade'
import { createHands } from './hands'
import { createHappening } from './happening'
import { createHours } from './hours'
import { createInFront } from './in-front'
import { createKeeper } from './kept'
import { createMornings } from './mornings'
import { lately } from './noticing'
import { createPages } from './pages'
import { createTram } from './ride'
import { createRiding } from './riding'
import { createScreen } from './screen'
import { BED_SPEED, BIKE_SPEED, CLOCK_SPEED, LONGEST_FRAME, SITTING_DARK } from './speeds'
import { createTalk } from './talk'
import { createThumbs } from './thumbs'
import { createWalker } from './walker'
import { createWay } from './way'

export { BED_SPEED, CLICK_PAUSE, CLOCK_SPEED } from './speeds'

/**
 * The game while it runs. It holds the one save, and changes it only by calling the rules. Phaser calls `tick` every
 * frame and reads where everyone is; React subscribes to `shown` and passes on the buttons. Neither changes the save.
 *
 * This file only puts the pieces together and passes things on. `hands` is what you press, `happening` what comes of it,
 * `doors` and `riding` how you get about, `hours` the clock and `mornings` your bed.
 */
export function createSession(start: Kept, { village, roll, pace = () => 1, isLed = () => false, isCalm = () => false, hasSteadyHands = () => false, isOnTitle = false, onFit, onKeep }: SessionOptions) {
  const now: Now = { save: start.save, room: rooms[start.here.room], isSitting: false, wantsPress: false }
  const thumbs = createThumbs()
  const pages = createPages()
  const cast = createCast(village)
  const fade = createFade()
  const way = createWay(village, isLed, start)
  const wants = lately((from: Save) => wantsYou(village, from))
  const keeper = createKeeper(start.save)
  const talk = createTalk(talkIsOver)
  const screen = createScreen()
  const stall = createStall(village)
  const tram = createTram(village)

  let { played } = start

  const walker = createWalker(start.here, {
    isFree: tile => isFree(now.room, now.save, tile, cast.standing),
    goThrough,
    isWayBack,
    setOff: from => cast.follow(from),
    arrived,
    press: pressA,
    goRound,
  })
  const inFront = createInFront({ village, now, walker, cast, way })
  const { look } = inFront
  const happening = createHappening({ village, now, walker, cast, pages, talk, way, look, onFit, cross, isCrossing, walkTo })
  const { say, apply, playDue } = happening
  const doors = createDoors({ now, walker, cast, fade, tram, look, playDue })
  const crossing = createCrossing({ village, now, walker, cast, doors, look, playDue, isCalm })
  const cableCar = createCableCar({ village, now, walker, doors, talk, thumbs, say, look, playDue, isCalm, hasSteadyHands })
  const mornings = createMornings({ village, now, doors, pages, tram, say })
  const riding = createRiding({ village, now, doors, mornings, pages, fade, tram, talk, stall, say })
  const hours = createHours({ village, now, walker, cast, tram, stall, look, apply, nodOff: mornings.nodOff })
  const hands = createHands({ village, now, roll, thumbs, walker, cast, pages, fade, talk, stall, crossing, cableCar, inFront, apply, playDue })

  // Your feet need all of these, and all of these need your feet. So do the end of a talk, and a day that ends somewhere else.
  function goThrough(tile: Tile) {
    return cableCar.getsIn(tile) || doors.goThrough(tile)
  }
  function isWayBack(tile: Tile) {
    return doors.isWayBack(tile)
  }
  function arrived() {
    hands.arrived()
  }
  function pressA() {
    return hands.pressA()
  }
  function goRound() {
    return hands.goRound()
  }
  function cross(to: string) {
    crossing.start(to)
  }
  function isCrossing() {
    return cableCar.isOn || crossing.comesFirst()
  }
  function walkTo(to: RoomId, place: Standing, halfway: () => void) {
    doors.fadeThrough(() => {
      halfway()
      doors.goTo(to, place)
    })
  }
  function talkIsOver() {
    look()
    playDue()
  }

  const kept = (): Kept => ({
    save: tram.toKeep(now.save, talk.isOn),
    here: tram.keeps ?? { room: now.room.id, at: walker.at, facing: walker.facing },
    following: way.following,
    played,
  })

  function publish(isPassing = false) {
    now.save = leansWith(now.save, now.room.id, walker.at)
    const { save, room, isSitting } = now
    if (keeper.isDue(save, isPassing)) {
      keeper.stored(save)
      onKeep?.(kept())
    }
    const isStill = !walker.isMoving && !walker.isFollowing
    screen.show({
      save,
      room: room.id,
      at: walker.at,
      facing: walker.facing,
      line: talk.line,
      hint: talk.isOn ? null : isSitting ? 'Stand up' : crossing.isOn || cableCar.isOn ? null : inFront.hint,
      goal: crossing.goal ?? cableCar.goal ?? way.words,
      following: way.following,
      page: talk.isOn ? null : pages.top,
      isSitting,
      isRiding: tram.to !== null,
      crossing: crossing.noise ?? cableCar.noise,
      around: crossing.words ?? cableCar.words ?? (isStill && hands.isFree ? describe(room, save, walker.at, walker.facing, cast.people, inFront.hint) : screen.now?.around ?? ''),
    })
  }

  if (isOnTitle)
    pages.open({ kind: 'title' })
  doors.goTo(now.room.id, start.here)
  publish()

  return {
    // For the world, read every frame.
    get room() { return now.room },
    get save() { return now.save },
    get walker() { return walker },
    get actors() { return cast.actors },
    get isRiding() { return tram.to !== null },
    /** The ferry at Nether Creak, whenever it is not tied up. */
    get crossing() { return crossing },
    get cableCar() { return cableCar },
    /** Something in front of you that A works on, right now. */
    get canPress() { return inFront.hint !== null && !walker.isMoving && hands.isFree },
    /** How dark the screen is, from 0 to 1. */
    get dark() { return fade.isOn ? fade.dark : now.isSitting ? SITTING_DARK : 0 },
    /** The part that last went in, and the seconds since. */
    get fitted() { return happening.fitted },
    /** Whoever is speaking. */
    get speaker() { return talk.line?.who ?? null },
    get isTalking() { return talk.isOn },
    /** Whoever is speaking, or will be next, or was last. */
    get about() { return talk.about },
    /** Whoever has something to tell you. */
    get wants() { return wants(now.save) },
    /** Where to walk next, when something is showing you the way. */
    get footprints(): readonly Tile[] { return way.footprints(now.save, { room: now.room.id, at: walker.at }, cast.people) },

    tick(elapsed: number) {
      const seconds = Math.min(elapsed, LONGEST_FRAME)
      happening.advance(seconds)
      fade.advance(seconds)
      talk.advance(seconds)
      let isPassing = false
      if (pages.top) {
        // Nor does a direction tried out while a page is open.
        thumbs.forgetFlick()
      }
      else {
        played += seconds
        // Somebody has walked in and got to where they were going: it may be them that a scene is waiting for.
        if (cast.advance(seconds, walker.at) && hands.isFree && !walker.isMoving)
          playDue()
        riding.advance(seconds)
        if (!talk.isOn)
          crossing.advance(seconds)
        cableCar.advance(seconds)
        if (hands.isFree) {
          isPassing = true
          hours.pass(seconds * CLOCK_SPEED * pace())
          const speed = now.save.gear.includes('bike') && now.room.outside ? BIKE_SPEED : TILES_A_SECOND
          walker.advance(seconds, speed, () => hands.isFree ? thumbs.next() : null)
          inFront.keepUp()
        }
        else {
          // A direction pressed while someone is talking does not walk you off once they stop.
          thumbs.forgetFlick()
          if (now.isSitting && !talk.isOn) {
            isPassing = true
            hours.pass(seconds * BED_SPEED)
          }
        }
      }
      publish(isPassing)
    },

    hold(who: string, direction: Direction | null) {
      thumbs.hold(who, direction)
    },

    /** Lets go of every held button. A tapped walk carries on: nobody is holding that. */
    letGo() {
      thumbs.letGo()
      now.wantsPress = false
    },

    /** The app has gone away: whatever you were doing stops, and everything is kept. */
    stop() {
      thumbs.letGo()
      now.wantsPress = false
      walker.stopFollowing()
      onKeep?.(kept())
    },

    pressA(): boolean {
      const did = pressA()
      publish()
      return did
    },

    /** Backs out of whatever is open. With nothing open, the notebook. */
    pressB() {
      if (!fade.isOn && !talk.isWaiting && !hands.closeTop() && !pages.top && !tram.to)
        pages.open({ kind: 'notebook' })
      publish()
    },

    /** Android's Back: closes one thing. False when there was nothing to close, and the app goes away. */
    goBack(): boolean {
      const did = hands.closeTop()
      publish()
      return did
    },

    /** A tap on the village. Open ground is left out for a player who asked for that. */
    tap(tile: Tile, tapsGround = true) {
      hands.tap(tile, tapsGround)
      publish()
    },

    open(page: AppPage) {
      // Not half way through a door, before the click has been heard, or over the top of somebody talking.
      if (fade.isOn || talk.isWaiting || talk.isOn)
        return
      walker.stopFollowing()
      pages.open(page)
      publish()
    },

    /** A page's own button. The ending counts as seen only now: until here, closing the app brings all of it round again. */
    closePage() {
      now.save = pageOver(now.save, pages.top)
      pages.close()
      look()
      playDue()
      publish()
    },

    /** Into the village from the title page. Somebody new is told who they are first, and the morning starts when they close that. */
    begin() {
      pages.clear()
      if (now.save.seen.length === 0 && now.save.day === 1)
        pages.open({ kind: 'hello' })
      else
        playDue()
      publish()
    },

    /** Something was chosen on a page: a rule to run on the save. The page closes unless it says to stay. */
    act(change: (save: Save) => Outcome, stay = false) {
      if (!stay)
        pages.close()
      const outcome = change(now.save)
      if (stay && outcome.says.length === 0 && !outcome.then && !outcome.fitted) {
        now.save = outcome.save
        look()
      }
      else {
        apply(outcome)
      }
      publish()
    },

    goToBed(night: 'slept' | 'slept-in' = 'slept') {
      mornings.goToBed(night)
      publish()
    },

    catchTram(to: Stop) {
      riding.catchTram(to)
      publish()
    },

    catchRailcar(to: Halt) {
      riding.catchRailcar(to)
      publish()
    },

    /** "Show me": the footprints lead to this job until it is done, or until you send them away. */
    follow(part: string | null) {
      way.follow(part)
      pages.clear()
      look()
      publish()
    },

    kept,
    /** Saturday evening on the pier, or Wednesday in a lane, for the page about it. */
    stall: stall as Stall,
    getShown: () => screen.now!,
    subscribe: screen.subscribe,
  }
}

export type Session = ReturnType<typeof createSession>
