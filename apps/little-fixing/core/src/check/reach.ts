import type { AreaId, Part, Save, Village } from '../rules/types'
import { everyPart, find, isDone } from '../rules/items'
import { asksToday, canFind, canGo, giveTicket } from '../rules/jobs'
import { messages } from '../rules/other-light'
import { newSave } from '../rules/save'
import { villages } from '../rules/villages'
import { scenes } from '../story/scenes'

/** How far anybody could ever get, with all the money and all the time in the world. */

/** Long after the last village down the line has opened. */
const ONE_DAY = 1000

export interface Reach {
  /** Every part that can go in, sooner or later. */
  parts: Set<string>
  areas: Set<AreaId>
}

/** Every scene has been played and every message answered, so all that is left to wait for is one repair and then another. */
const everythingSaid: Pick<Save, 'seen' | 'flashes'> = {
  seen: scenes.map(({ id }) => id),
  flashes: { letters: '', said: Object.fromEntries(messages.map(({ id }) => [id, { day: 1, answer: '' }])) },
}

/** The biggest place of work there is in the areas that are open. */
function movedIn(village: Village, save: Save): Save {
  const place = village.places.findLast(({ area }) => canGo(save, area))
  return place ? { ...save, place: place.id } : save
}

/** The rules throw when a part waits for one that is not there, so nothing that does is ever asked for. */
function withoutTypos(village: Village): Village {
  const names = new Set(everyPart(village).map(({ id }) => id))
  const isWritten = ({ needs }: Part) => needs.every(id => names.has(id))
  return everyPart(village).every(isWritten) ? village : withoutTypos({ ...village, parts: village.parts.filter(isWritten), extras: village.extras.filter(isWritten) })
}

/** What nobody ever asks for, and you find for yourself: the drip in your own bathroom. */
const toBeFound = (village: Village, save: Save) => everyPart(village).filter(({ id, comesFrom }) => comesFrom === 'you' && canFind(village, save, id))

/** Fits everything that can be asked for or found, over and over, until there is nothing new. */
export function reach(everything: Village): Reach {
  const village = withoutTypos(everything)
  const { needs: largePrinterNeeds } = village.gear.find(({ id }) => id === 'large-printer')!
  const hasLargePrinter = (save: Save) => !largePrinterNeeds || isDone(village, save, largePrinterNeeds)
  let save = movedIn(village, { ...newSave(0), day: ONE_DAY, ...everythingSaid })
  for (;;) {
    const ready = [...asksToday(village, save), ...toBeFound(village, save)].filter(({ area, big }) => canGo(save, area) && (!big || hasLargePrinter(save)))
    // The last door is opened from in front of it, so it only has to be somewhere they can ask.
    const atTheDoor = asksToday(village, save).filter(({ area, opens }) => opens === area)
    const next = [...ready, ...atTheDoor]
    if (next.length === 0)
      break
    save = {
      ...save,
      fitted: { ...save.fitted, ...Object.fromEntries(next.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])) },
      open: [...new Set([...save.open, ...next.flatMap(({ opens }) => opens ?? [])])],
    }
    if (isDone(village, save, 'tram-lever'))
      save = giveTicket(save)
    save = movedIn(village, save)
  }
  return { parts: new Set(Object.keys(save.fitted)), areas: new Set([...save.open, ...villages.map(({ id }) => id)].filter(area => canGo(save, area))) }
}

/** What a part is still waiting for, in words. */
export function waitsFor(village: Village, { parts, areas }: Reach, id: string): string {
  const { needs, area, askAt = area } = find(village, id)
  const missing = needs.filter(other => !parts.has(other))
  const unknown = missing.filter(other => !everyPart(village).some(part => part.id === other))
  if (unknown.length > 0)
    return `${unknown.join(' and ')}, which does not exist`
  if (missing.length > 0)
    return missing.map(other => find(village, other).name.toLowerCase()).join(' and ')
  return areas.has(askAt) ? 'a printer or a plastic nobody can buy' : 'a place nobody can get to'
}
