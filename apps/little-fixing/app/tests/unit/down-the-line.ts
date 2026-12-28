import type { Save, VillageId } from '@ld/little-fixing-core'
import type { Kept } from '@/game/kept'
import { arriving, find, partsOf, village, villages } from '@ld/little-fixing-core'

/** For tests of the railcar and the villages it goes to. */

export const STATION = { room: 'station', at: { x: 10, y: 9 }, facing: 'down' } as const satisfies Kept['here']
export const LANE = { room: 'much-rattling', at: { x: 5, y: 7 }, facing: 'down' } as const satisfies Kept['here']
export const POND = { room: 'nether-creak', at: { x: 5, y: 7 }, facing: 'down' } as const satisfies Kept['here']
export const RATTLING = villages.find(({ id }) => id === 'much-rattling')!

/** In, and made of what each of them should be. */
export const goneIn = (ids: string[], day = 5): Save['fitted'] => Object.fromEntries(ids.map(id => [id, { day, plastic: find(village, id).plastic, pieces: 9 }]))

/** The same as `railcarSave`, for any of them, on a day when all of them are open. The ones before it have had nobody in. */
export function villageSave(id: VillageId, mended = 11, { fitted, seen = [], ...patch }: Partial<Save> = {}): Partial<Save> {
  const base = railcarSave(0, { day: 40, ...patch, seen: [arriving(id), ...seen] })
  return { ...base, fitted: { ...base.fitted, ...goneIn(partsOf(villages.find(one => one.id === id)!).slice(0, mended), 33), ...fitted } }
}

/** Ten in the morning on a day the railcar runs, with Little Fixing mended and this many of Much Rattling’s eleven. */
export function railcarSave(mended = 0, patch: Partial<Save> = {}): Partial<Save> {
  const home = village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')
  return {
    day: 25,
    minute: 10 * 60,
    cash: 100,
    hasTicket: true,
    open: village.areas.map(({ id }) => id),
    place: 'works-3',
    fitted: { ...goneIn(home), ...goneIn(partsOf(RATTLING).slice(0, mended), 23) },
    ...patch,
    seen: ['railcar-out', 'rail-first', ...mended > 0 ? [arriving('much-rattling')] : [], ...patch.seen ?? []],
  }
}
