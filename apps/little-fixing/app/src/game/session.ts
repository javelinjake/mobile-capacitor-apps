import type { Direction, Door, Line, Night, Outcome, RoomId, Save, Standing, Target, Tile } from '@ld/little-fixing-core'
import type { Stall } from './evening'
import type { Kept } from './kept'
import type { AppPage } from './pages'
import type { Stop } from './ride'
import type { SessionOptions } from './shown'
import { ahead, describe, doorOn, endingOver, isFree, isLastTramWaiting, labelFor, passTime, playScene, press, questLeft, rooms, sceneIn, sleep, STALL_CLOSES, starOf, stepAside, targetOn, TILES_A_SECOND, told, wake, walkTo, wantsYou, whoCarries } from '@ld/little-fixing-core'
import { createCast } from './cast'
import { createStall } from './evening'
import { createFade } from './fade'
import { createKeeper } from './kept'
import { isInEarshot, isYoursDone, lately } from './noticing'
import { createPages } from './pages'
import { createTram } from './ride'
import { createScreen } from './screen'
import { BED_SPEED, BIKE_SPEED, CLICK_PAUSE, CLOCK_SPEED, LONGEST_FRAME, SITTING_DARK } from './speeds'
import { createTalk } from './talk'
import { createThumbs } from './thumbs'
import { createWalker } from './walker'
import { createWay } from './way'

export { BED_SPEED, CLICK_PAUSE, CLOCK_SPEED } from './speeds'

/**
 * The game while it runs. It holds the one save, and changes it only by calling the rules. Phaser calls `tick` every
 * frame and reads where everyone is; React subscribes to `shown` and passes on the buttons. Neither changes the save.
 */
export function createSession(start: Kept, { village, roll, pace = () => 1, isLed = () => false, isOnTitle = false, onFit, onKeep }: SessionOptions) {
  const thumbs = createThumbs()
  const pages = createPages()
  const cast = createCast(village)
  const fade = createFade()
  const way = createWay(village, isLed, start)
  const wants = lately((from: Save) => wantsYou(village, from))
  const keeper = createKeeper(start.save)
  const talk = createTalk(() => {
    look()
    playDue()
  })
  const screen = createScreen()
  const stall = createStall(village)
  const tram = createTram(village)

  let { save, played } = start
  let room = rooms[start.here.room]
  let isSitting = false
  let hint: string | null = null
  /** Part of a village minute not passed yet. */
  let spare = 0
  let fitted = { part: null as string | null, since: Number.POSITIVE_INFINITY }
  /** A was pressed part way to a tile. It counts on that tile, and no later. */
  let wantsPress = false
  /** The tile you last tapped. */
  let heading: Tile | null = null

  const walker = createWalker(start.here, {
    isFree: tile => isFree(room, save, tile, cast.standing),
    goThrough: (tile) => {
      const door = doorOn(room, tile)
      if (!door || door.shut?.(save))
        return false
      fadeThrough(() => enter(door.to))
      return true
    },
    setOff: from => cast.follow(from),
    arrived,
    press: () => pressA(),
    goRound: () => heading && walkTo(room, save, walker.at, heading, cast.standing),
  })

  /** Nothing else is going on: you can walk, and A does what you are facing. */
  function isFreeToAct(): boolean {
    return !talk.isOn && !talk.isWaiting && !pages.top && !isSitting && !fade.isOn
  }

  /** Somebody you tap waits for you. Anybody else on the move will be out of the way by the time you get there. */
  function headFor(tile: Tile) {
    cast.waitFor(cast.on(tile))
    heading = tile
    walker.follow(walkTo(room, save, walker.at, tile, cast.standing))
  }

  const targetAhead = (): Target | null => targetOn(room, save, ahead(walker.at, walker.facing), cast.people)

  function look() {
    const target = targetAhead()
    hint = target ? labelFor(village, save, target) : null
    way.look(save, room.id)
  }

  function arrived() {
    const wanted = wantsPress
    wantsPress = false
    look()
    if (playDue() || !wanted)
      return
    // Along to the printer, up, A, all before the step is over: the turn comes first, as you pressed them.
    const steering = thumbs.now()
    if (steering && targetOn(room, save, ahead(walker.at, steering), cast.people)) {
      walker.face(steering)
      look()
    }
    if (targetAhead()) {
      walker.stopFollowing()
      pressA()
    }
  }

  function fadeThrough(halfway: () => void) {
    walker.stopFollowing()
    fade.through(halfway, isSitting ? SITTING_DARK : 0)
    isSitting = false
  }

  function enter({ room: to, entrance }: Door['to']) {
    goTo(to, rooms[to].entrances[entrance]!)
  }

  function goTo(to: RoomId, place: Standing) {
    room = rooms[to]
    walker.put(place)
    // Not one meant for something in the last room.
    wantsPress = false
    cast.enter(to, save, place.at, room.area === 'lighthouse' ? whoCarries(save) : null, tram.riders)
    look()
    playDue()
  }

  /** Something happens in this room, once whoever it starts with is here and near enough. True when it has just begun. */
  function playDue(): boolean {
    if (talk.isOn || talk.isWaiting || pages.top)
      return false
    const scene = sceneIn(village, save, room.id)
    if (!scene)
      return false
    const star = cast.actors.find(({ who }) => who === starOf(scene))
    if (!star)
      cast.send(save, walker.at)
    if (!star || !isInEarshot(room, star.at, walker.at))
      return false
    apply(playScene(village, save, scene))
    return true
  }

  /** Someone speaks. Whatever else was going on stops. */
  function say(says: Line[], then: (() => void) | null = null) {
    walker.stopFollowing()
    talk.say(says, then)
  }

  /**
   * The night goes by while the screen is dark, so nobody sees it turn into morning. It is worked out only then: the store
   * may have handed over your ticket since you shut your eyes.
   */
  function wakeUp(toMorning: (evening: Save) => Save, night: Night) {
    pages.clear()
    fadeThrough(() => {
      tram.getOff()
      const { save: after, says } = wake(village, save, toMorning(save), night)
      save = after
      // What you are told first. A scene that starts the day plays once that is over.
      if (says.length > 0)
        say(says)
      goTo('bedroom', rooms.bedroom.entrances.bedside!)
    })
  }

  function apply(outcome: Outcome) {
    save = outcome.save
    const { then } = outcome
    const finish = then === 'sit'
      ? () => { isSitting = true }
      : then ? () => pages.open(then) : null
    if (outcome.fitted) {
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
    if (isSitting) {
      isSitting = false
      return true
    }
    if (walker.isMoving) {
      wantsPress = true
      return true
    }
    const target = targetAhead()
    if (target)
      apply(beforeBed(press(village, save, target, roll(), cast.actors)))
    return true
  }

  /** What the stall took goes in with the rest of the day's money, before you see what it came to. */
  function beforeBed(outcome: Outcome): Outcome {
    const { then } = outcome
    const packed = typeof then === 'object' && then.kind === 'bedtime' ? stall.packUp(outcome.save) : null
    return packed ? { ...packed, then } : outcome
  }

  /** Closes whatever is on top. False when nothing is open, or what is open is not for backing out of. */
  function closeTop(): boolean {
    const { top } = pages
    if (talk.isOn)
      talk.stop()
    else if (pages.back())
      // Backing out of being asked a favour is a "Not now", said out loud, whichever button did it.
      apply(top?.kind === 'quest' ? questLeft(village, save, top.quest) : { save, says: [] })
    else if (isSitting)
      isSitting = false
    else
      return false
    return true
  }

  /** The village clock, in whole minutes. Stops early when a print finishes while you sit and wait. */
  function passClock(minutes: number) {
    // The last tram won't go without you, and nor does the night.
    if (tram.isLast || isLastTramWaiting(village, save))
      return
    spare += minutes
    while (spare >= 1) {
      spare--
      const before = save
      const after = passTime(village, before, 1)
      if (after.day !== before.day) {
        spare = 0
        wakeUp(evening => passTime(village, evening, 1), isSitting ? 'nodded-off-sitting' : 'nodded-off')
        return
      }
      save = after
      // Nobody gets off a moving tram.
      if (!tram.to) {
        // You have been to whoever you tapped, or thought better of it.
        if (!walker.isFollowing)
          cast.waitFor(null)
        cast.send(save, walker.at)
        // Something has appeared where you are standing: the market goes up at four, whoever is on the quay.
        const clear = walker.isMoving ? null : stepAside(room, save, walker.at, cast.standing)
        if (clear)
          walker.put({ at: clear, facing: walker.facing })
      }
      // What A does can change by itself: a print finishes, or it is late enough to go to bed.
      if (!walker.isMoving)
        look()
      const packed = save.minute === STALL_CLOSES ? stall.packUp(save) : null
      const isReady = isSitting && isYoursDone(before, after)
      if (packed || isReady) {
        spare = 0
        isSitting = false
        apply(packed ?? { save, says: told.printerBeeps(save) })
        return
      }
    }
  }

  function moveRide(seconds: number) {
    const now = fade.isOn ? null : tram.advance(seconds, talk.isOn)
    if (now === 'there') {
      const room = tram.to!
      fadeThrough(() => {
        // Off it only once it is dark: a game kept before then puts you down at the stop.
        tram.getOff()
        enter({ room, entrance: 'off-the-tram' })
      })
    }
    else if (now) {
      save = save.seen.includes(now.id) ? save : { ...save, seen: [...save.seen, now.id] }
      say(now.says)
    }
  }

  const kept = (): Kept => ({
    save: tram.toKeep(save, talk.isOn),
    // Half way along the line there is nowhere to come back to, so you get off where you were going.
    here: tram.to ? { room: tram.to, ...rooms[tram.to].entrances['off-the-tram']! } : { room: room.id, at: walker.at, facing: walker.facing },
    following: way.following,
    played,
  })

  function publish(isPassing = false) {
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
      hint: talk.isOn ? null : isSitting ? 'Stand up' : hint,
      goal: way.words,
      following: way.following,
      page: talk.isOn ? null : pages.top,
      isSitting,
      isRiding: tram.to !== null,
      around: isStill && isFreeToAct() ? describe(room, save, walker.at, walker.facing, cast.people, hint) : screen.now?.around ?? '',
    })
  }

  if (isOnTitle)
    pages.open({ kind: 'title' })
  goTo(room.id, start.here)
  publish()

  return {
    // For the world, read every frame.
    get room() { return room },
    get save() { return save },
    get walker() { return walker },
    get actors() { return cast.actors },
    get isRiding() { return tram.to !== null },
    /** Something in front of you that A works on, right now. */
    get canPress() { return hint !== null && !walker.isMoving && isFreeToAct() },
    /** How dark the screen is, from 0 to 1. */
    get dark() { return fade.isOn ? fade.dark : isSitting ? SITTING_DARK : 0 },
    /** The part that last went in, and the seconds since. */
    get fitted() { return fitted },
    /** Whoever is speaking. */
    get speaker() { return talk.line?.who ?? null },
    get isTalking() { return talk.isOn },
    /** Whoever is speaking, or will be next, or was last. */
    get about() { return talk.about },
    /** Whoever has something to tell you. */
    get wants() { return wants(save) },
    /** Where to walk next, when something is showing you the way. */
    get footprints(): readonly Tile[] { return way.footprints(save, { room: room.id, at: walker.at }, cast.people) },

    tick(elapsed: number) {
      const seconds = Math.min(elapsed, LONGEST_FRAME)
      fitted.since += seconds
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
        if (cast.advance(seconds, walker.at) && isFreeToAct() && !walker.isMoving)
          playDue()
        moveRide(seconds)
        if (isFreeToAct()) {
          isPassing = true
          passClock(seconds * CLOCK_SPEED * pace())
          const speed = save.gear.includes('bike') && room.outside ? BIKE_SPEED : TILES_A_SECOND
          walker.advance(seconds, speed, () => isFreeToAct() ? thumbs.next() : null)
        }
        else {
          // A direction pressed while someone is talking does not walk you off once they stop.
          thumbs.forgetFlick()
          if (isSitting && !talk.isOn) {
            isPassing = true
            passClock(seconds * BED_SPEED)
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
      wantsPress = false
    },

    /** The app has gone away: whatever you were doing stops, and everything is kept. */
    stop() {
      thumbs.letGo()
      wantsPress = false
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
      if (!fade.isOn && !talk.isWaiting && !closeTop() && !pages.top && !tram.to)
        pages.open({ kind: 'notebook' })
      publish()
    },

    /** Android's Back: closes one thing. False when there was nothing to close, and the app goes away. */
    goBack(): boolean {
      const did = closeTop()
      publish()
      return did
    },

    /** A tap on the village. While someone talks it moves the talk on. */
    tap(tile: Tile) {
      if (talk.isOn || isSitting)
        pressA()
      else if (isFreeToAct())
        headFor(tile)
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
      if (pages.top?.kind === 'ending')
        save = endingOver(save)
      pages.close()
      look()
      playDue()
      publish()
    },

    /** Into the village from the title page. */
    begin() {
      pages.clear()
      playDue()
      publish()
    },

    /** Something was chosen on a page: a rule to run on the save. The page closes unless it says to stay. */
    act(change: (save: Save) => Outcome, stay = false) {
      if (!stay)
        pages.close()
      const outcome = change(save)
      if (stay && outcome.says.length === 0 && !outcome.then && !outcome.fitted) {
        ;({ save } = outcome)
        look()
      }
      else {
        apply(outcome)
      }
      publish()
    },

    goToBed() {
      wakeUp(evening => sleep(village, evening), 'slept')
      publish()
    },

    catchTram(to: Stop) {
      pages.clear()
      tram.getOn(save, to)
      fadeThrough(() => goTo('tram', rooms.tram.entrances.aboard!))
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
    /** Saturday evening on the pier, for the page about it. */
    stall: stall as Stall,
    getShown: () => screen.now!,
    subscribe: screen.subscribe,
  }
}

export type Session = ReturnType<typeof createSession>
