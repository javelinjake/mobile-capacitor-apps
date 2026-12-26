import type { RoomId } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Outcome } from './outcome'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { QUIET_FROM } from '../rules/calendar'
import { isPartyOn, PARTY } from '../rules/party'
import { atTheParty } from '../story/party'

const hello = (who: Who) => `party-${who}`

/** One line from everybody at the housewarming, the first time you say hello to them. */
export function partyTalk(save: Save, who: Who): Outcome | null {
  if (!isPartyOn(save) || save.seen.includes(hello(who)))
    return null
  return { save: { ...save, seen: [...save.seen, hello(who)] }, says: [{ who, words: atTheParty[who] }] }
}

/**
 * Everybody in your house who you have not said hello to, whoever is in the room with you first. Nobody, until Bex has said
 * hers, and nobody after ten, when bed is a good idea again.
 */
export function yetToGreet(village: Village, save: Save, here: RoomId | null = null): Who[] {
  if (!isPartyOn(save) || !save.seen.includes(PARTY) || save.minute >= QUIET_FROM)
    return []
  return (Object.keys(atTheParty) as Who[])
    .filter(who => !save.seen.includes(hello(who)))
    .map(who => ({ who, room: whereIs(village, save, who)?.room }))
    .filter(({ room }) => room !== undefined && rooms[room].area === 'home')
    .sort((one, other) => Number(other.room === here) - Number(one.room === here))
    .map(({ who }) => who)
}
