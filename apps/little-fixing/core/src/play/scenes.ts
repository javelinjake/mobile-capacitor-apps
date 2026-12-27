import type { RoomId } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Scene } from '../story/types'
import type { FinaleId, Outcome } from './outcome'
import { haltFor } from '../places/route'
import { haveBeenTo } from '../rules/big-day-prints'
import { bigDayOn, putOff } from '../rules/big-days'
import { passTime } from '../rules/day'
import { ask, fit, measure } from '../rules/jobs'
import { FOR_THE_SKERRY, goesToTheSkerry } from '../rules/other-light'
import { isPartyOn } from '../rules/party'
import { village as theVillage } from '../rules/village'
import { scenes } from '../story/scenes'
import * as told from '../story/told'
import { isNightOfTheLight } from '../story/when'

/** When a scene plays, and what it leaves behind. */

const isDue = (village: Village, save: Save, { id, when }: Scene) => !save.seen.includes(id) && when(village, save)

/** The first scene waiting to happen in this room. */
export function sceneIn(village: Village, save: Save, room: RoomId): Scene | null {
  return scenes.find(scene => scene.rooms?.includes(room) && isDue(village, save, scene)) ?? null
}

const ON_THE_LAST_TRAM = scenes.find(({ id }) => id === 'last-tram')!.cast!

/** A scene that somebody would tell you if you talked to them. Nobody says much on the last tram, or talks shop at a party, so theirs keep until the morning. */
export function sceneWith(village: Village, save: Save, who: Who): Scene | null {
  if (isPartyOn(save) || (isNightOfTheLight(save) && ON_THE_LAST_TRAM.includes(who)))
    return null
  return scenes.find(scene => scene.with === who && isDue(village, save, scene)) ?? null
}

/** A job that a scene brings, and nobody asks you for in person: the note under the door. */
export function noteWaiting(village: Village, save: Save): Scene | null {
  return scenes.find(scene => scene.asks && scene.cast && isDue(village, save, scene)) ?? null
}

/**
 * The next part of the story, when somebody has just gone on ahead to it and you are meant to follow. Only on the side of
 * the line that `here` is on: what is waiting in a village is an hour away from anybody at home, and the other way about.
 */
export function sceneAhead(village: Village, save: Save, here: RoomId | null = null): Scene | null {
  const side = haltFor(here ?? 'bedroom')
  return scenes.find(scene => scene.leads && haltFor(scene.rooms?.[0] ?? 'bedroom') === side && isDue(village, save, scene)) ?? null
}

/** Whoever you have to be near before it starts: the first person in it. */
export const starOf = ({ cast, with: whom }: Scene): Who | null => cast?.[0] ?? whom ?? null

/**
 * Plays it, once ever. The ending, and the last scene in a village down the line, do not count until they are over
 * (`pageOver`): if the phone closes the app half way through, it all comes round again.
 */
export function playScene(village: Village, save: Save, { id, says, opens, asks, isByHeart, designs = [], lastsUntil }: Scene): Outcome {
  const marked = opens?.kind === 'ending' || opens?.kind === 'finale' ? save : { ...save, seen: [...save.seen, id], designs: [...new Set([...save.designs, ...designs])] }
  const until = lastsUntil === 'the-hour' ? Math.ceil(save.minute / 60) * 60 : lastsUntil?.(save.day)
  const seen = until === undefined ? marked : passTime(village, marked, until - save.minute)
  const told = asks ? ask(village, seen, asks) : seen
  return { save: asks && isByHeart ? measure(told, asks) : told, says, ...(opens ? { then: opens } : {}) }
}

/** The light has been round, and everybody has said what they had to say. If they were to have had fireworks that evening, they have them the evening after. */
export function endingOver(save: Save): Save {
  if (save.seen.includes('the-light'))
    return save
  const big = bigDayOn(save.day)
  const waits = big?.waitsForTheLight && !haveBeenTo(save, big.id)
  return { ...save, seen: [...save.seen, 'the-light', ...waits ? [putOff(save.day)] : []] }
}

/** A page has been closed. For the two that are a scene of their own, that is when they count as seen. */
export function pageOver(save: Save, page: { kind: string, village?: FinaleId } | null): Save {
  if (page?.kind === 'ending')
    return endingOver(save)
  const scene = page?.kind === 'finale' ? scenes.find(({ opens }) => opens?.kind === 'finale' && opens.village === page.village) : undefined
  if (!scene || save.seen.includes(scene.id))
    return save
  const after = { ...save, seen: [...save.seen, scene.id] }
  return page?.village === 'other-light' ? handedToMerrin(after) : after
}

/** Nothing is fitted to anything. You hold it out, and they take it home. */
function handedToMerrin(save: Save): Save {
  return goesToTheSkerry(fit(theVillage, save, FOR_THE_SKERRY, 0))
}

/** The night the light comes back. It waits for you, and so does everything else. */
export function isLastTramWaiting(village: Village, save: Save): boolean {
  return save.seen.includes('the-light') && sceneIn(village, save, 'tram')?.id === 'last-tram'
}

/** Whoever is going up the lighthouse with you: one for each piece of the lens gear you have, in the order the pieces go in. */
export function whoCarries({ carrying, fitted }: Save): Who[] {
  const { pieces = 0 } = fitted['lens-gear'] ?? {}
  return carrying.filter(({ part }) => part === 'lens-gear').flatMap((_, index) => told.whoCarries(pieces + index) ?? [])
}
