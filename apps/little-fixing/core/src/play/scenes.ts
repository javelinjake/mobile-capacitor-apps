import type { RoomId } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Scene } from '../story/types'
import type { Outcome } from './outcome'
import { passTime } from '../rules/day'
import { ask } from '../rules/jobs'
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

/** A scene that somebody would tell you if you talked to them. Nobody says much on the last tram, so theirs keep until the morning. */
export function sceneWith(village: Village, save: Save, who: Who): Scene | null {
  if (isNightOfTheLight(save) && ON_THE_LAST_TRAM.includes(who))
    return null
  return scenes.find(scene => scene.with === who && isDue(village, save, scene)) ?? null
}

/** A job that a scene brings, and nobody asks you for in person: the note under the door. */
export function noteWaiting(village: Village, save: Save): Scene | null {
  return scenes.find(scene => scene.asks && scene.cast && isDue(village, save, scene)) ?? null
}

/** The next part of the story, when somebody has just gone on ahead to it and you are meant to follow. */
export function sceneAhead(village: Village, save: Save): Scene | null {
  return scenes.find(scene => scene.leads && isDue(village, save, scene)) ?? null
}

/** Whoever you have to be near before it starts: the first person in it. */
export const starOf = ({ cast, with: whom }: Scene): Who | null => cast?.[0] ?? whom ?? null

/**
 * Plays it, once ever. The ending is the one that does not count until it is over (`endingOver`): if the phone closes the
 * app half way through, it all comes round again.
 */
export function playScene(village: Village, save: Save, { id, says, opens, asks, lastsUntil }: Scene): Outcome {
  const marked = opens?.kind === 'ending' ? save : { ...save, seen: [...save.seen, id] }
  const seen = lastsUntil ? passTime(village, marked, lastsUntil(save.day) - save.minute) : marked
  return { save: asks ? ask(village, seen, asks) : seen, says, ...(opens ? { then: opens } : {}) }
}

/** The light has been round, and everybody has said what they had to say. */
export function endingOver(save: Save): Save {
  return save.seen.includes('the-light') ? save : { ...save, seen: [...save.seen, 'the-light'] }
}

/** The night the light comes back. It waits for you, and so does everything else. */
export function isLastTramWaiting(village: Village, save: Save): boolean {
  return save.seen.includes('the-light') && sceneIn(village, save, 'tram')?.id === 'last-tram'
}

/** Whoever is carrying the other end of the next piece of the lens gear, up the lighthouse with you. */
export function whoCarries(save: Save): Who | null {
  return save.carrying.some(({ part }) => part === 'lens-gear') ? told.whoCarries(save.fitted['lens-gear']?.pieces ?? 0) : null
}
