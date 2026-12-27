import type { SightId, Tile, Village } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Doors } from './doors'
import type { Now } from './now'
import type { Walker } from './walker'
import { GOES_BY, goesBy, goesRound, landsProperly, rooms, sceneIn, sightWords, windsItself } from '@ld/little-fixing-core'

interface Around {
  village: Village
  now: Now
  walker: Walker
  cast: Cast
  doors: Doors
  look: () => void
  playDue: () => boolean
  isCalm: () => boolean
}

/** Seconds from one bank to the other, once round in the middle, and getting on or off. */
const ACROSS = 3.6
const ROUND = 2.2
const ABOARD = 0.4

/** Shares of the way: where everything is that is not on dry land. */
export interface Afloat {
  /** From where it is tied up, 0, to the mill, 1. */
  along: number
  /** How far round it has gone in the middle, from 0 to 1. */
  round: number
  /** The tile you get on from, and then the one you get off on to. */
  shore: Tile
  /** How far each of you is from your own bit of bank, 0, to the deck, 1. Null for somebody who is not going. */
  you: number | null
  osk: number | null
  /** It stops a yard before the mill. That is about a gate. */
  isShort: boolean
  /** Which way it is going, or is about to. */
  heading: 'left' | 'right'
}

/** Something to look at on the way over, and how many seconds ago it came. */
export interface Sight { id: SightId, since: number }

const isHome = ({ along }: Afloat) => along < 0.5

/** One thing at a time: somebody gets on or off, or the ferry goes. */
interface Leg {
  along?: number
  you?: number
  osk?: number
  /** Nothing moves until this is so. */
  until?: () => boolean
  /** What happens once it is done. */
  then?: () => void
}

/**
 * Across the pond at Nether Creak. The rules have already let you on. The hours do not pass while you are on it, and you
 * count as being on the other side from the start, so a game put away half way over is never one with nobody in it.
 */
export function createCrossing({ village, now, walker, cast, doors, look, playDue, isCalm }: Around) {
  let afloat: Afloat | null = null
  let legs: Leg[] = []
  let isRound = false
  /** Legs until you are off it. What is left after those is only the ferry going home. */
  let yours = 0
  let sight: Sight | null = null
  /** What has gone by so far, so that nothing does twice in a row. */
  const hasGoneBy: SightId[] = []

  const oskIsOnTheStage = () => {
    const { stage } = rooms['nether-creak'].spots
    return cast.actors.some(({ who, at, path, along }) => who === 'Osk' && along === 1 && path.length === 0 && at.x === stage!.at.x && at.y === stage!.at.y)
  }

  function settle() {
    afloat = null
    legs = []
    yours = 0
  }

  function off(facing: Walker['facing']) {
    walker.face(facing)
    look()
    playDue()
  }

  /** The flag is up, and Osk has not been over about it yet. */
  const isFlagUp = () => sceneIn(village, now.save, 'nether-creak')?.id === 'the-other-bank'

  /**
   * The one time that Osk crosses without you. The ferry waits at the mill until the two of them have spoken, and then goes
   * home by itself. If you have only just got off the railcar, all of that has been going on without you. Wherever else Osk
   * was, at a jigsaw or counting frogs, it is by water: never round by the bridge, or out of a door over there.
   */
  function bringOsk() {
    const { stage } = rooms['nether-creak'].spots
    const lands = rooms['nether-creak'].entrances['off-the-ferry-mill']!.at
    const goesHome: Leg[] = [{ until: () => !isFlagUp() }, { along: 0 }]
    const isOverThere = cast.actors.some(({ who, at }) => who === 'Osk' && at.x >= lands.x)
    const landOsk = () => {
      cast.land('Osk', lands)
      playDue()
    }
    if (isOverThere || isCalm()) {
      if (!isOverThere)
        cast.land('Osk', lands)
      afloat = { along: 1, round: 0, shore: lands, you: null, osk: null, isShort: false, heading: 'right' }
      legs = goesHome
      return
    }
    cast.land('Osk', stage!.at)
    cast.board('Osk')
    afloat = { along: 0, round: 0, shore: stage!.at, you: null, osk: 0, isShort: false, heading: 'right' }
    legs = [{ osk: 1 }, { along: 1 }, { osk: 0, then: landOsk }, ...goesHome]
  }

  function start(entrance: string) {
    const lands = now.room.entrances[entrance]!
    if (isCalm()) {
      settle()
      doors.fadeThrough(() => {
        walker.put(lands)
        off(lands.facing)
      })
      return
    }
    const isOut = entrance === 'off-the-ferry-mill'
    const osk = !windsItself(now.save) && oskIsOnTheStage() ? 1 : undefined
    const wasAlong = afloat?.along ?? 0
    isRound = goesRound(now.save)
    afloat = { along: wasAlong, round: 0, shore: walker.at, you: 0, osk: osk === undefined ? null : afloat?.osk ?? 0, isShort: !landsProperly(now.save), heading: 'right' }
    // Home is on Osk's side of it. Going the other way, it has to come and get you.
    legs = isOut
      ? [...wasAlong > 0 ? [{ along: 0 }] : [], { you: 1, osk }, { along: 1 }, { you: 0 }, { along: 0 }, { osk: osk && 0 }]
      : [{ osk }, { along: 1 }, { you: 1 }, { along: 0 }, { you: 0, osk: osk && 0 }]
    yours = legs.findIndex(({ you }) => you === 0) + 1
    sight = { id: goesBy(now.save, hasGoneBy), since: 0 }
    hasGoneBy.push(sight.id)
    walker.put({ at: lands.at, facing: isOut ? 'right' : 'left' })
  }

  /** Towards where this leg ends, for this long. True once it is there. */
  function go(ferry: Afloat, { along, you, osk, until }: Leg, seconds: number): boolean {
    if (until && !until())
      return false
    const nearer = (from: number, to: number, takes: number) => from < to ? Math.min(to, from + seconds / takes) : Math.max(to, from - seconds / takes)
    if (along !== undefined) {
      ferry.heading = along > ferry.along ? 'right' : 'left'
      // Nothing to hold the oar: half way over it goes once round, and then it remembers.
      const isDue = isRound && ferry.round < 1 && ferry.you === 1 && (along === 1 ? ferry.along >= 0.5 : ferry.along <= 0.5)
      if (isDue)
        ferry.round = nearer(ferry.round, 1, ROUND)
      else
        ferry.along = nearer(ferry.along, along, ACROSS)
    }
    if (you !== undefined && ferry.you !== null)
      ferry.you = nearer(ferry.you, you, ABOARD)
    if (osk !== undefined && ferry.osk !== null)
      ferry.osk = nearer(ferry.osk, osk, ABOARD)
    return (along === undefined || ferry.along === along) && (you === undefined || ferry.you === you) && (osk === undefined || ferry.osk === osk || ferry.osk === null)
  }

  return {
    start,
    /** You are waiting for it, or on it, or watching Osk come over on it. Either way there is nothing else to do. */
    get isOn() { return yours > 0 || cast.isAboard },
    /** Osk is on the way over to say sorry. It has taken since 1998, so everybody watches. */
    get isOskComing() { return cast.isAboard },
    /** Whether what there is to say has to wait for the ferry. With the flag up, this is what sends Osk over. */
    comesFirst(): boolean {
      if (!afloat && now.room.id === 'nether-creak' && isFlagUp())
        bringOsk()
      return yours > 0 || cast.isAboard
    },
    get afloat(): Readonly<Afloat> | null { return afloat },
    get sight(): Readonly<Sight> | null { return sight },
    /** What is going by, on the line at the bottom, for as long as you are out there with it. */
    get goal(): string | null { return yours > 0 && sight ? sightWords[sight.id] : null },
    get words(): string | null { return yours > 0 && sight ? `You’re on the ferry. ${sightWords[sight.id]}.` : null },
    /** What it sounds like: somebody rowing, or a rope being wound. */
    get noise() { return yours === 0 && !cast.isAboard ? null : windsItself(now.save) ? 'winding' as const : 'oar' as const },

    /** Once you have gone indoors nobody is watching it go home, and it is just there. */
    advance(seconds: number) {
      if (sight) {
        const since = sight.since + seconds
        sight = since < GOES_BY && now.room.id === 'nether-creak' ? { ...sight, since } : null
      }
      if (!afloat)
        return
      if (now.room.id !== 'nether-creak' || (yours === 0 && afloat.osk !== null && !cast.isAboard && !oskIsOnTheStage()))
        return settle()
      const [leg] = legs
      if (!leg || !go(afloat, leg, seconds))
        return
      legs = legs.slice(1)
      leg.then?.()
      // Nobody is on it any more. It may be going home by itself.
      if (leg.osk === 0)
        afloat.osk = null
      // You are on. The next dry land is where you count as being already.
      if (leg.you === 1)
        afloat.shore = walker.at
      if (yours > 0 && --yours === 0) {
        afloat.you = null
        off(rooms['nether-creak'].entrances[isHome(afloat) ? 'off-the-ferry-home' : 'off-the-ferry-mill']!.facing)
      }
      if (legs.length === 0)
        settle()
    },
  }
}

export type Crossing = ReturnType<typeof createCrossing>
