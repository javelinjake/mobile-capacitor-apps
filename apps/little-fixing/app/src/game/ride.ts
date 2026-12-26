import type { Announcement, Chat, Door, RoomId, Save, Standing, Village, VillageId, Who } from '@ld/little-fixing-core'
import { announcements, chats, createDice, RAILCAR_HOME, rideTakes, rooms, sceneIn, whereIs } from '@ld/little-fixing-core'

/** Seconds from one stop to the next. Nobody has ever minded. */
export const RIDE_SECONDS = 9
/** And into the ride when somebody starts to talk, once you have looked out of the window. */
const QUIET_SECONDS = 1.5

const LAST_TRAM = 'last-tram'

export type Stop = 'street' | 'harbour' | 'pier' | 'station'
export const STOPS: Stop[] = ['street', 'harbour', 'pier', 'station']

/** Where the railcar goes: Arthur’s yard, or a village down the line. */
export type Halt = typeof RAILCAR_HOME | VillageId

interface Ride {
  /** The room you sit in while it goes along. */
  inside: 'tram' | 'railcar'
  landing: Door['to']
  /** Where you are put down if the app closes on the way. */
  keeps: Door['to']
  /** Village minutes that have gone by when you get off, on top of any that went by while you sat there. */
  takes: number
  left: number
  /** Overheard once you have had a moment to look out of the window, and then gone. */
  chat: Chat | Announcement | null
  aboard: (Standing & { who: Who })[]
  /** The village clock waits for everybody to get off this one. */
  isLast: boolean
}

/** One never heard before, if there is any left. */
function pick<Spoken extends { id: string }>(save: Save, all: Spoken[], label: string): Spoken | null {
  const fresh = all.filter(({ id }) => !save.seen.includes(id))
  const pool = fresh.length > 0 ? fresh : all
  return pool.length === 0 ? null : createDice(save, `${label} ${save.minute}`).pick(pool)
}

/** Len drives, and whoever you will overhear is sitting there. Nobody chats over a scene that happens on the way. */
function onTheTram(village: Village, save: Save, to: Stop): Ride {
  const scene = sceneIn(village, save, 'tram')
  // Nobody is on it who is out at sea, or home in bed.
  const isAbout = (who: Who) => whereIs(village, save, who) !== null
  const chat = scene ? null : pick(save, chats.filter(({ when, riders }) => (!when || when(village, save)) && riders.every(isAbout)), 'tram')
  const { spots } = rooms.tram
  const landing = { room: to, entrance: 'off-the-tram' } as const
  return {
    inside: 'tram',
    landing,
    // Half way along the line there is nowhere to come back to, so you get off where you were going.
    keeps: landing,
    takes: 0,
    left: RIDE_SECONDS,
    chat,
    aboard: [{ who: 'Len', ...spots.driver! }, ...(chat?.riders ?? []).map((who, index) => ({ who, ...spots[index === 0 ? 'rider' : `rider-${index + 1}`]! }))],
    isLast: scene?.id === LAST_TRAM,
  }
}

/** Arthur drives, and tells you all about it. */
function onTheRailcar(village: Village, save: Save, from: Halt, to: Halt): Ride {
  const fit = announcements.filter(one => (one.isHome ? to === RAILCAR_HOME : one.to ? to === one.to : true) && (!one.when || one.when(village, save)))
  // The first thing he ever says, he has been saving up.
  const chat = fit.find(({ id }) => id === 'rail-first') ?? pick(save, fit, 'railcar')
  return {
    inside: 'railcar',
    landing: { room: to, entrance: 'off-the-railcar' },
    // The hour has not gone by yet, so it is as if you had never got on.
    keeps: { room: from, entrance: 'off-the-railcar' },
    takes: rideTakes(save),
    left: RIDE_SECONDS,
    chat,
    aboard: [{ who: 'Arthur', ...rooms.railcar.spots.driver! }],
    isLast: false,
  }
}

/** The tram while you are on it, or the railcar. It never pulls in on top of somebody talking. */
export function createTram(village: Village) {
  let ride: Ride | null = null
  return {
    /** Where it is taking you, or null when you are not on it. */
    get to(): RoomId | null { return ride?.landing.room ?? null },
    get landing() { return ride!.landing },
    get takes() { return ride?.takes ?? 0 },
    get isLast() { return ride?.isLast ?? false },
    get riders() { return ride?.aboard ?? [] },
    /** Both say which room to sit in. */
    getOn(save: Save, to: Stop): RoomId {
      ride = onTheTram(village, save, to)
      return ride.inside
    },
    catchRailcar(save: Save, from: RoomId, to: Halt): RoomId {
      ride = onTheRailcar(village, save, from as Halt, to)
      return ride.inside
    },
    getOff() {
      ride = null
    },
    /** Where to put you down if the app closes now. Null when you are not on anything. */
    get keeps(): { room: RoomId } & Standing | null {
      return ride && { room: ride.keeps.room, ...rooms[ride.keeps.room].entrances[ride.keeps.entrance]! }
    },
    /** The last tram left half way through what is said on it comes round again. Everybody waited for you. */
    toKeep(save: Save, isTalking: boolean): Save {
      return ride?.isLast && isTalking ? { ...save, seen: save.seen.filter(id => id !== LAST_TRAM) } : save
    },
    /** Goes on for this long. Says what there is to overhear, once, and then when it is there. */
    advance(seconds: number, isTalking: boolean): Chat | Announcement | 'there' | null {
      if (!ride)
        return null
      ride.left -= seconds
      const { chat, left } = ride
      if (isTalking || left > RIDE_SECONDS - QUIET_SECONDS)
        return null
      ride.chat = null
      return chat ?? (left <= 0 ? 'there' : null)
    },
  }
}

export type Tram = ReturnType<typeof createTram>
