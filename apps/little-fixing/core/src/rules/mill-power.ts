import type { Job, Printer, Save } from './types'
import { ownPrinters } from './printers'
import { villages } from './villages'

/**
 * Mill power, from Nether Creak: a wire over the hill to one of your printers, which then takes half as long over anything.
 * You choose which, and can change your mind. The travelling one is out in your bag, and a wire is no use to it.
 */

export const MILL_POWER = 'mill-power'

/** Out of 100. */
const TAKES = villages.find(({ gives }) => gives.reward === MILL_POWER)!.gives.printerTakes!

export const hasMillPower = ({ rewards }: Pick<Save, 'rewards'>): boolean => rewards.includes(MILL_POWER)

/** Whether this is the one the wire goes to. */
export const isOnTheMill = (save: Pick<Save, 'wire'>, printerId: string | undefined): boolean => printerId !== undefined && save.wire === printerId

const quicker = (minutes: number) => Math.ceil(minutes * TAKES / 100)
const slower = (minutes: number) => Math.ceil(minutes * 100 / TAKES)

/** Village minutes for something on this printer, by what it would take on any other. */
export const onTheMill = (save: Pick<Save, 'wire'>, printerId: string | undefined, minutes: number): number => isOnTheMill(save, printerId) ? quicker(minutes) : minutes

const paced = (job: Job, pace: (minutes: number) => number): Job => ({ ...job, left: pace(job.left), takes: pace(job.takes) })

/**
 * Moves the wire. What is printing goes on from where it was, twice as quick on the one that has it now and as slow as
 * anybody else’s on the one that had it, so the time a printer says it has left is always the time it takes.
 */
export function pluggedIn(save: Save, printerId: string): Save {
  if (!hasMillPower(save) || save.wire === printerId || !ownPrinters(save).some(({ id }) => id === printerId))
    return save
  const change = (printer: Printer): Printer => {
    if (!printer.job)
      return printer
    if (printer.id === printerId)
      return { ...printer, job: paced(printer.job, quicker) }
    return printer.id === save.wire ? { ...printer, job: paced(printer.job, slower) } : printer
  }
  return { ...save, wire: printerId, printers: save.printers.map(change) }
}
