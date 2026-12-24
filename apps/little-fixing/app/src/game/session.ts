import type { Direction, Door, Line, Outcome, PlasticId, Room, Save, ThingId, Tile, Village } from '@ld/little-fixing-core'
import {
  ahead,
  BEDSIDE,
  clockWords,
  doorOn,
  firstMorning,
  goal,
  HOME,
  isFree,
  labelFor,
  lines,
  morningNews,
  newSave,
  notebook,
  passTime,
  press,
  printerBeeps,
  printIn,
  rooms,
  thingOn,
  walkTo,
  whereIsBex,
} from '@ld/little-fixing-core'
import { createThumbs } from './thumbs'
import { createWalker } from './walker'

/** Village minutes to one real second: walking about, and sitting on the bed. */
export const CLOCK_SPEED = 2
export const BED_SPEED = 45
/** Seconds to fade out through a door, and the same again to fade in. */
const FADE = 0.2
/** How dark it is while you sit with your eyes shut, from 0 to 1. */
const SITTING_DARK = 0.55
/** Seconds after a part goes in before anyone speaks, so the click has the moment to itself. */
export const CLICK_PAUSE = 0.7
/** One frame never counts for more, so coming back to the app does not jump time. */
const LONGEST_FRAME = 0.05

/** What React draws. A new object only when something in it has changed. */
export interface Shown {
  save: Save
  room: Room['id']
  at: Tile
  facing: Direction
  line: Line | null
  /** What A will do, or null when there is nothing in front of you. */
  hint: string | null
  goal: string
  panel: 'plastic' | 'controls' | null
  isSitting: boolean
  /** You have walked out to the high street, which is as far as the village goes. */
  isOut: boolean
  /** On top of that: "Start again?" */
  isAskingAgain: boolean
}

export interface SessionOptions {
  village: Village
  /** The dice for how soon a wrong plastic cracks, from 0 up to 1. */
  roll: () => number
  /** A part has just gone in: the click and the buzz. */
  onFit: () => void
}

/**
 * The game while it runs. It holds the one save, and changes it only by calling the rules. Phaser calls `tick` every
 * frame and reads where everyone is; React subscribes to `shown` and passes on the buttons. Neither changes the save.
 */
export function createSession({ village, roll, onFit }: SessionOptions) {
  const thumbs = createThumbs()
  const listeners = new Set<() => void>()

  let save: Save
  let room: Room
  let bexIsHere: boolean
  let talk: Line[] = []
  /** Lines held back until the click has been heard. */
  let soon: { lines: Line[], wait: number } | null = null
  let panel: Shown['panel'] = null
  /** What Controls was opened on top of, to go back to. */
  let panelBeforeControls: Shown['panel'] = null
  let isSitting = false
  let isOut = false
  let isAskingAgain = false
  let hint: string | null = null
  /** Part of a village minute not passed yet. */
  let spare = 0
  let fade: { along: number, halfway: (() => void) | null } | null = null
  let sinceFit = Number.POSITIVE_INFINITY
  /** A was pressed part way to a tile. It counts on that tile, and no later. */
  let wantsPress = false
  let shown: Shown

  const walker = createWalker(HOME, {
    isFree: tile => isFree(room, save, tile, bexIsHere),
    goThrough: (tile) => {
      const door = doorOn(room, tile)
      if (door)
        fadeThrough(() => enter(door.to))
      return door !== null
    },
    arrived,
    press: () => pressA(),
  })

  function begin() {
    const morning = firstMorning(village, newSave())
    save = morning.save
    room = rooms[HOME.room]
    bexIsHere = whereIsBex(save) === room.id
    talk = morning.says
    soon = null
    panel = null
    isSitting = false
    isOut = false
    isAskingAgain = false
    spare = 0
    fade = null
    sinceFit = Number.POSITIVE_INFINITY
    wantsPress = false
    thumbs.letGo()
    walker.put(HOME)
    look()
  }

  /** Nothing else is going on: you can walk, and A does what you are facing. */
  function isFreeToAct(): boolean {
    return talk.length === 0 && !soon && !panel && !isSitting && !isOut && !fade
  }

  function thingAhead(): ThingId | null {
    return thingOn(room, ahead(walker.at, walker.facing), bexIsHere)
  }

  function look() {
    const thing = thingAhead()
    hint = thing ? labelFor(save, thing) : null
  }

  function arrived() {
    look()
    if (!wantsPress)
      return
    wantsPress = false
    // Along to the printer, up, A, all before the step is over: the turn comes first, as you pressed them.
    const steering = thumbs.now()
    if (steering && thingOn(room, ahead(walker.at, steering), bexIsHere)) {
      walker.face(steering)
      look()
    }
    if (thingAhead()) {
      walker.stopFollowing()
      pressA()
    }
  }

  function fadeThrough(halfway: () => void) {
    walker.stopFollowing()
    // From as dark as it already is, or the room would light up for a moment first.
    fade = { along: isSitting ? SITTING_DARK : 0, halfway }
    isSitting = false
  }

  function enter(to: Door['to']) {
    if (to === 'street') {
      isOut = true
      return
    }
    goTo(to)
  }

  function goTo(place: { room: Room['id'], at: Tile, facing: Direction }) {
    room = rooms[place.room]
    bexIsHere = whereIsBex(save) === room.id
    walker.put(place)
    look()
  }

  /** Someone speaks. Whatever else was going on stops. */
  function say(says: Line[]) {
    talk = says
    walker.stopFollowing()
  }

  /** The night goes by while the screen is dark, so nobody sees it turn into morning. */
  function wakeUp(morning: Save, says: Line[]) {
    fadeThrough(() => {
      save = morning
      goTo(BEDSIDE)
      say(says)
    })
  }

  function apply(outcome: Outcome) {
    if (outcome.then === 'wake') {
      wakeUp(outcome.save, outcome.says)
      return
    }
    save = outcome.save
    if (outcome.fitted) {
      sinceFit = 0
      soon = { lines: outcome.says, wait: CLICK_PAUSE }
      onFit()
    }
    else {
      say(outcome.says)
    }
    if (outcome.then === 'choose')
      panel = 'plastic'
    if (outcome.then === 'sit')
      isSitting = true
    look()
  }

  function pressA() {
    if (fade || soon)
      return
    if (isOut) {
      // The filled button on the card. Not the question on top of it: that one is worth a look first.
      if (!isAskingAgain)
        isOut = false
      return
    }
    if (panel) {
      if (panel === 'controls')
        panel = panelBeforeControls
      return
    }
    if (talk.length > 0) {
      talk = talk.slice(1)
      return
    }
    if (isSitting) {
      isSitting = false
      return
    }
    if (walker.isMoving) {
      wantsPress = true
      return
    }
    const thing = thingAhead()
    if (thing)
      apply(press(village, save, thing, roll()))
  }

  /** Back out of whatever is open. With nothing open, the notebook. */
  function pressB() {
    if (fade || soon)
      return
    if (!closeTop())
      say(notebook(village, save))
  }

  /** Closes whatever is on top. False when nothing is open. */
  function closeTop(): boolean {
    if (panel)
      panel = panel === 'controls' ? panelBeforeControls : null
    else if (talk.length > 0)
      talk = []
    else if (isSitting)
      isSitting = false
    else if (isAskingAgain)
      isAskingAgain = false
    else if (isOut)
      isOut = false
    else
      return false
    return true
  }

  /** The village clock, in whole minutes. Stops early when a print finishes while you sit and wait. */
  function passClock(minutes: number) {
    spare += minutes
    while (spare >= 1) {
      spare--
      const before = save
      const after = passTime(village, before, 1)
      if (after.day !== before.day) {
        spare = 0
        wakeUp(after, [...(isSitting ? lines.noddedOffSitting : lines.noddedOff), ...morningNews(village, before, after)])
        return
      }
      save = after
      // What A does can change by itself: a print finishes, or it is late enough to go to bed.
      if (!walker.isMoving)
        look()
      if (isSitting && after.shelf.length > before.shelf.length) {
        spare = 0
        isSitting = false
        say(printerBeeps(clockWords(after.minute)))
        return
      }
    }
  }

  function moveFade(seconds: number) {
    if (!fade)
      return
    fade.along += seconds / FADE
    if (fade.along >= 1 && fade.halfway) {
      const { halfway } = fade
      fade.halfway = null
      halfway()
    }
    if (fade.along >= 2)
      fade = null
  }

  function publish() {
    const next: Shown = {
      save,
      room: room.id,
      at: walker.at,
      facing: walker.facing,
      line: talk[0] ?? null,
      hint: talk.length > 0 ? null : isSitting ? 'Stand up' : hint,
      goal: goal(village, save),
      panel,
      isSitting,
      isOut,
      isAskingAgain,
    }
    if (shown && (Object.keys(next) as (keyof Shown)[]).every(key => next[key] === shown[key]))
      return
    shown = next
    for (const listener of listeners)
      listener()
  }

  begin()
  publish()

  return {
    // For the world, read every frame.
    get room() { return room },
    get save() { return save },
    get walker() { return walker },
    get bexIsHere() { return bexIsHere },
    /** Something in front of you that A works on, right now. */
    get canPress() { return hint !== null && !walker.isMoving && isFreeToAct() },
    /** How dark the screen is, from 0 to 1. */
    get dark() { return fade ? 1 - Math.abs(1 - fade.along) : isSitting ? SITTING_DARK : 0 },
    /** Seconds since a part last went in. */
    get sinceFit() { return sinceFit },
    get isTalking() { return talk.length > 0 },

    tick(elapsed: number) {
      const seconds = Math.min(elapsed, LONGEST_FRAME)
      sinceFit += seconds
      if (panel !== 'controls') {
        moveFade(seconds)
        if (soon) {
          soon.wait -= seconds
          if (soon.wait <= 0) {
            const { lines: held } = soon
            soon = null
            say(held)
          }
        }
        if (isFreeToAct()) {
          passClock(seconds * CLOCK_SPEED)
          walker.advance(seconds, () => isFreeToAct() ? thumbs.next() : null)
        }
        else {
          // A direction pressed while someone is talking does not walk you off once they stop.
          thumbs.forgetFlick()
          if (isSitting && talk.length === 0)
            passClock(seconds * BED_SPEED)
        }
      }
      else {
        // Nor does one pressed to try it out while Controls is open.
        thumbs.forgetFlick()
      }
      publish()
    },

    hold(who: string, direction: Direction | null) {
      thumbs.hold(who, direction)
    },

    /** Lets go of every held button. A tapped walk carries on: nobody is holding that. */
    letGo() {
      thumbs.letGo()
      wantsPress = false
    },

    /** The app has gone away: whatever you were doing stops. */
    stop() {
      thumbs.letGo()
      wantsPress = false
      walker.stopFollowing()
    },

    pressA() {
      pressA()
      publish()
    },

    pressB() {
      pressB()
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
      if (talk.length > 0 || isSitting)
        pressA()
      else if (isFreeToAct())
        walker.follow(walkTo(room, save, walker.at, tile, bexIsHere))
      publish()
    },

    choosePlastic(plastic: PlasticId) {
      if (panel !== 'plastic')
        return
      panel = null
      apply(printIn(village, save, plastic))
      publish()
    },

    openControls() {
      // Not half way through a door, or before the click has been heard. Both are over in a moment.
      if (isOut || fade || soon)
        return
      if (panel !== 'controls')
        panelBeforeControls = panel
      walker.stopFollowing()
      panel = 'controls'
      publish()
    },

    closeControls() {
      if (panel === 'controls')
        panel = panelBeforeControls
      publish()
    },

    /** From the end card: back to the lane to carry on, or the first morning again, which asks first. */
    stayHere() {
      isOut = false
      isAskingAgain = false
      publish()
    },
    askAgain() {
      isAskingAgain = isOut
      publish()
    },
    startAgain() {
      begin()
      publish()
    },

    getShown: () => shown,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type Session = ReturnType<typeof createSession>
