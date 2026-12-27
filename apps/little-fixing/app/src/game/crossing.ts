import type { Tile } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Doors } from './doors'
import type { Now } from './now'
import type { Walker } from './walker'
import { goesRound, rooms, windsItself } from '@ld/little-fixing-core'

interface Around {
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
  /** Which way it is going, or is about to. */
  heading: 'left' | 'right'
}

const isHome = ({ along }: Afloat) => along < 0.5

/** One thing at a time: somebody gets on or off, or the ferry goes. */
interface Leg { along?: number, you?: number, osk?: number }

/**
 * Across the pond at Nether Creak. The rules have already let you on. The hours do not pass while you are on it, and you
 * count as being on the other side from the start, so a game put away half way over is never one with nobody in it.
 */
export function createCrossing({ now, walker, cast, doors, look, playDue, isCalm }: Around) {
  let afloat: Afloat | null = null
  let legs: Leg[] = []
  let isRound = false
  /** Legs until you are off it. What is left after those is only the ferry going home. */
  let yours = 0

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
    afloat = { along: wasAlong, round: 0, shore: walker.at, you: 0, osk: osk === undefined ? null : afloat?.osk ?? 0, heading: 'right' }
    // Home is on Osk's side of it. Going the other way, it has to come and get you.
    legs = isOut
      ? [...wasAlong > 0 ? [{ along: 0 }] : [], { you: 1, osk }, { along: 1 }, { you: 0 }, { along: 0 }, { osk: osk && 0 }]
      : [{ osk }, { along: 1 }, { you: 1 }, { along: 0 }, { you: 0, osk: osk && 0 }]
    yours = legs.findIndex(({ you }) => you === 0) + 1
    walker.put({ at: lands.at, facing: isOut ? 'right' : 'left' })
  }

  /** Towards where this leg ends, for this long. True once it is there. */
  function go(ferry: Afloat, { along, you, osk }: Leg, seconds: number): boolean {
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
    /** You are waiting for it, or on it. */
    get isOn() { return yours > 0 },
    get afloat(): Readonly<Afloat> | null { return afloat },
    /** What it sounds like: somebody rowing, or a rope being wound. */
    get noise() { return yours === 0 ? null : windsItself(now.save) ? 'winding' as const : 'oar' as const },

    /** Once you have gone indoors nobody is watching it go home, and it is just there. */
    advance(seconds: number) {
      if (!afloat)
        return
      if (now.room.id !== 'nether-creak' || (yours === 0 && afloat.osk !== null && !oskIsOnTheStage()))
        return settle()
      const [leg] = legs
      if (!leg || !go(afloat, leg, seconds))
        return
      legs = legs.slice(1)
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
