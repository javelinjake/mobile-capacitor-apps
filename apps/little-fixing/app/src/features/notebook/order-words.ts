import type { Order, OrderStage, PlaceId, Save, Village } from '@ld/little-fixing-core'
import { clockWords, orderStage, packsItself, pounds } from '@ld/little-fixing-core'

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
const NEAREST: OrderStage[] = ['with-you', 'ready', 'printing', 'not-started']

/** The oldest first at each stage. */
export function inOrder(save: Save): Order[] {
  return NEAREST.flatMap(stage => save.orders.filter(({ id }) => orderStage(save, id) === stage))
}

/** How far it has got, and what to do about it. */
export function stageWords(village: Village, save: Save, { id }: Order): string {
  const where = BY_THE_PRINTERS[save.place]
  switch (orderStage(save, id)) {
    case 'with-you': return 'Packed. Take it to Pat'
    case 'ready': return packsItself(village, save) ? `Packed, and waiting ${where}` : `Ready. Box it up ${where}`
    case 'printing': {
      const index = save.printers.findIndex(({ job }) => job?.for === id)
      return `On printer ${index + 1}, ready at ${clockWords(save.minute + save.printers[index]!.job!.left)}`
    }
    case 'not-started': return `Not started. Print it ${where}`
  }
}

/** What they come to, however many there are. */
export function totalWords({ orders }: Save): string {
  const total = orders.reduce((sum, { price }) => sum + price, 0)
  return orders.length === 1
    ? `It waits as long as it takes. ${pounds(total)} when you post it.`
    : `They wait as long as it takes. ${pounds(total)} if you post them all.`
}
