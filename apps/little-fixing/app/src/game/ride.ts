import type { Chat, RoomId, Save, Standing, Village, Who } from '@ld/little-fixing-core'
import { chats, createDice, rooms, sceneIn, whereIs } from '@ld/little-fixing-core'

/** Seconds from one stop to the next. Nobody has ever minded. */
export const RIDE_SECONDS = 9
/** And into the ride when somebody starts to talk, once you have looked out of the window. */
const QUIET_SECONDS = 1.5

const LAST_TRAM = 'last-tram'

export type Stop = 'street' | 'harbour' | 'pier' | 'station'
export const STOPS: Stop[] = ['street', 'harbour', 'pier', 'station']

interface Ride {
  to: Stop & RoomId
  left: number
  /** Overheard once you have had a moment to look out of the window, and then gone. */
  chat: Chat | null
  /** The village clock waits for everybody to get off this one. */
  isLast: boolean
}

/** Something overheard, never heard before if there is any left. Nobody chats over a scene that happens on the way. */
function startRide(village: Village, save: Save, to: Stop): Ride {
  const scene = sceneIn(village, save, 'tram')
  // Nobody is on it who is out at sea, or home in bed.
  const isAbout = (who: Who) => whereIs(village, save, who) !== null
  const fit = chats.filter(({ when, riders }) => (!when || when(village, save)) && riders.every(isAbout))
  const fresh = fit.filter(({ id }) => !save.seen.includes(id))
  const pool = fresh.length > 0 ? fresh : fit
  const chat = scene || pool.length === 0 ? null : createDice(save, `tram ${save.minute}`).pick(pool)
  return { to, left: RIDE_SECONDS, chat, isLast: scene?.id === LAST_TRAM }
}

/** Len drives, and whoever you will overhear is sitting there. */
function whoIsAboard({ chat }: Ride): (Standing & { who: Who })[] {
  const { spots } = rooms.tram
  return [{ who: 'Len', ...spots.driver! }, ...(chat?.riders ?? []).map((who, index) => ({ who, ...spots[index === 0 ? 'rider' : `rider-${index + 1}`]! }))]
}

/** The tram while you are on it. It never pulls in on top of somebody talking. */
export function createTram(village: Village) {
  let ride: Ride | null = null
  return {
    /** Where it is taking you, or null when you are not on it. */
    get to() { return ride?.to ?? null },
    get isLast() { return ride?.isLast ?? false },
    get riders() { return ride ? whoIsAboard(ride) : [] },
    getOn(save: Save, to: Stop) {
      ride = startRide(village, save, to)
    },
    getOff() {
      ride = null
    },
    /** The last tram left half way through what is said on it comes round again. Everybody waited for you. */
    toKeep(save: Save, isTalking: boolean): Save {
      return ride?.isLast && isTalking ? { ...save, seen: save.seen.filter(id => id !== LAST_TRAM) } : save
    },
    /** Goes on for this long. Says what there is to overhear, once, and then when it is there. */
    advance(seconds: number, isTalking: boolean): Chat | 'there' | null {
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
