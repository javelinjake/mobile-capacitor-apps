import type { AreaId, Save, Village } from '../rules/types'
import { find, isDone } from '../rules/items'
import { asksToday, canGo, giveTicket } from '../rules/jobs'
import { newSave } from '../rules/save'

/** How far anybody could ever get, with all the money and all the time in the world. */

export interface Reach {
  /** Every part that can go in, sooner or later. */
  parts: Set<string>
  areas: Set<AreaId>
}

/** The biggest place of work there is in the areas that are open. */
function movedIn(village: Village, save: Save): Save {
  const place = village.places.findLast(({ area }) => canGo(save, area))
  return place ? { ...save, place: place.id } : save
}

/** The rules throw when a part waits for one that is not there, so nothing that does is ever asked for. */
function withoutTypos(village: Village): Village {
  const names = new Set(village.parts.map(({ id }) => id))
  const parts = village.parts.filter(({ needs }) => needs.every(id => names.has(id)))
  return parts.length === village.parts.length ? village : withoutTypos({ ...village, parts })
}

/** Fits everything that can be asked for, over and over, until nobody asks for anything new. */
export function reach(everything: Village): Reach {
  const village = withoutTypos(everything)
  const { needs: largePrinterNeeds } = village.gear.find(({ id }) => id === 'large-printer')!
  const hasLargePrinter = (save: Save) => !largePrinterNeeds || isDone(village, save, largePrinterNeeds)
  // Late enough in the year for all of it: a part whose day has not come round is only early, and not out of reach.
  let save = movedIn(village, { ...newSave(0), day: Math.max(1, ...village.parts.map(({ from = 1 }) => from)) })
  for (;;) {
    const ready = asksToday(village, save).filter(({ area, big }) => canGo(save, area) && (!big || hasLargePrinter(save)))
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
  return { parts: new Set(Object.keys(save.fitted)), areas: new Set(save.open.filter(area => canGo(save, area))) }
}

/** What a part is still waiting for, in words. */
export function waitsFor(village: Village, { parts, areas }: Reach, id: string): string {
  const { needs, area, askAt = area } = find(village, id)
  const missing = needs.filter(other => !parts.has(other))
  const unknown = missing.filter(other => !village.parts.some(part => part.id === other))
  if (unknown.length > 0)
    return `${unknown.join(' and ')}, which does not exist`
  if (missing.length > 0)
    return missing.map(other => find(village, other).name.toLowerCase()).join(' and ')
  return areas.has(askAt) ? 'a printer or a plastic nobody can buy' : 'a place nobody can get to'
}
