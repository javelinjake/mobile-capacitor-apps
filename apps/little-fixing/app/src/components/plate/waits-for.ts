import type { Plate, Save, SkillId } from '@ld/little-fixing-core'
import { madeInWords, nextPlateFor, ownPrinters, printsLeft, toSettleOn, village } from '@ld/little-fixing-core'

/** A repair on a plate has something to settle at the bench, and this is what. Short, because it is said in the one line under the plate. */
export const TO_SETTLE: Record<SkillId, string> = {
  fit: 'There’s room to leave round one of them first.',
  layer: 'There’s a first layer to lay before it starts.',
  plate: 'There are pieces to lay out before it starts.',
  way: 'There’s a way up to choose before it starts.',
  shape: 'There’s a shape to draw before it starts.',
  gears: 'There are gears to choose before it starts.',
}

/** What a plate is waiting for: the plastic, a bigger printer, you, or only its turn. */
export function waitsFor(save: Save, plate: Plate): string {
  if (printsLeft(save, plate) < plate.things.length)
    return `Not enough ${madeInWords(village, plate)} yet`
  if (plate.kind === 'large' && !ownPrinters(save).some(({ kind }) => kind === 'large'))
    return 'Needs a large printer'
  const free = ownPrinters(save).filter(({ id }) => nextPlateFor(village, save, id) === plate)
  if (free.length === 0)
    return 'Waiting for a printer'
  return free.every(({ id }) => toSettleOn(village, save, plate, id).length > 0) ? 'Something to settle at the bench first' : 'There’s a printer free for it'
}
