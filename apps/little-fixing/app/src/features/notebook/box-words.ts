import type { Box, BoxStage, PlaceId, Save, Village } from '@ld/little-fixing-core'
import { boxPays, boxStage, findItem, packsItself, pounds, printing, printsOn, stillToLay, uses } from '@ld/little-fixing-core'
import { readyAt } from '@/lib/ready-at'

/** Where your printers are, to end a sentence with. */
const BY_THE_PRINTERS: Record<PlaceId, string> = {
  'box-room': 'in your room',
  'garage': 'in the garage',
  'shop': 'at your shop',
  'works-1': 'at the works',
  'works-2': 'at the works',
  'works-3': 'at the works',
}

/** Nearest to being paid for comes first. */
const NEAREST: BoxStage[] = ['with-you', 'ready', 'printing', 'waiting', 'to-lay']

/** The oldest first at each stage. */
export function inOrder(save: Save): Box[] {
  return NEAREST.flatMap(stage => save.boxes.filter(box => boxStage(save, box) === stage))
}

const isStarted = (save: Save, { id, pieces }: Box) => pieces.some(({ isDone }) => isDone) || printing(save).some(print => print.for === id)

/** How far it has got, and what to do about it. */
export function stageWords(village: Village, save: Save, box: Box): string {
  const where = BY_THE_PRINTERS[save.place]
  switch (boxStage(save, box)) {
    case 'with-you': return 'Packed. Take it to Pat'
    case 'ready': return packsItself(village, save) ? `Packed, and waiting ${where}` : `Ready. Tape it up ${where}`
    case 'printing': {
      const left = save.printers.flatMap(({ job }) => job && printsOn(job).some(print => print.for === box.id) ? [job.left] : [])
      return `Printing. Ready at ${readyAt(save, Math.max(...left))}`
    }
    case 'waiting': return 'On a plate, waiting for a printer'
    case 'to-lay': return isStarted(save, box) ? `${stillToLay(save, box).length} of ${box.pieces.length} still to lay out ${where}` : `Not started. Lay it out ${where}`
  }
}

/** Whether there is the plastic for what is still to print of it, or null once it is all on a plate. What is laid out already has first go at the spool. */
export function hasEnough(village: Village, save: Save, box: Box): { isEnough: boolean, words: string } | null {
  const { plastic } = box
  const left = stillToLay(save, box)
  if (left.length === 0)
    return null
  // Something big takes more than one print’s worth, and it says so, or the number would look wrong.
  const needed = left.reduce((sum, item) => sum + uses(findItem(village, item)), 0)
  const spare = save.spools[plastic] - save.plates.filter(plate => plate.plastic === plastic).reduce((sum, { things }) => sum + things.length, 0)
  if (spare >= needed)
    return { isEnough: true, words: `You’ve enough ${plastic} for it.` }
  return { isEnough: false, words: spare > 0 ? `You’ve ${plastic} for ${spare} of the ${needed}${needed > left.length ? ' prints it takes' : ''}.` : `You’ve no ${plastic} for it yet.` }
}

/** What they come to, however many there are. */
export function totalWords({ boxes }: Save): string {
  const total = boxes.reduce((sum, box) => sum + boxPays(box), 0)
  return boxes.length === 1
    ? `It waits as long as it takes. ${pounds(total)} when you post it.`
    : `They wait as long as it takes. ${pounds(total)} if you post them all.`
}
