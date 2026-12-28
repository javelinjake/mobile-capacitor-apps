import type { RewardId } from './rewards'
import type { BenchId, Job, Print, Printer, Save, Village, VillageId } from './types'
import { villages } from './villages'

/**
 * Every printer and every workbench, asked about in one place. The rest of the rules, the pages and the pictures all come
 * here, because how big a plate is and how many printers a place holds both change with what you have been given.
 */

const AT_HOME: Record<Exclude<BenchId, VillageId>, true> = { harbour: true, allotments: true, station: true, observatory: true }
/** Every workbench with a socket, one in each village as well. A save with a print on a bench that is not here will not open. */
export const BENCHES = [...Object.keys(AT_HOME), ...villages.map(({ id }) => id)] as readonly BenchId[]

/** What finishing the works gives you: small printers with a bigger plate. */
export const BIG_PLATE: RewardId = 'big-plate'

export type PlateKind = 'small' | 'large'

/** Squares along each side of a plate, in this kind of printer. */
export function plateSize({ rules }: Village, { rewards }: Pick<Save, 'rewards'>, kind: PlateKind): number {
  const { small, large, smallWithReward } = rules.printers.plates
  if (kind === 'large')
    return large
  return rewards.includes(BIG_PLATE) ? smallWithReward : small
}

/** The ones that stay where you work. The travelling printer goes about in your bag, and takes up no room. */
export function ownPrinters(save: Pick<Save, 'printers'>): Printer[] {
  return save.printers.filter(({ kind }) => kind !== 'travelling')
}

/** How many of your own there is room for where you work now. */
export function printersItHolds({ places }: Village, { place }: Pick<Save, 'place'>): number {
  return places.find(({ id }) => id === place)!.printers
}

/** How many more would fit. A save from when there was room for more keeps every one it has, and that is no room at all. */
export function roomForPrinters(village: Village, save: Save): number {
  return Math.max(0, printersItHolds(village, save) - ownPrinters(save).length)
}

/** Everything a printer is making: the one thing, or all there is on the plate. */
export function printsOn(job: Printer['job']): Print[] {
  if (!job)
    return []
  const { left: _left, takes: _takes, plate, ...print } = job
  return plate ? plate.map(({ print: one }) => one) : [print]
}

/** What is on a printer with some of it let go of. The rest of a plate goes on printing, and with nothing left the printer is free. */
export function jobWithout(job: Job, isKept: (print: Print) => boolean): Job | null {
  if (!job.plate)
    return isKept(job) ? job : null
  const plate = job.plate.filter(({ print }) => isKept(print))
  return plate.length > 0 ? { ...plate[0]!.print, left: job.left, takes: job.takes, plate } : null
}

/** Everything that is on any of the printers now. */
export const printing = (save: Pick<Save, 'printers'>): Print[] => save.printers.flatMap(({ job }) => printsOn(job))

/**
 * The workbench the travelling printer is on. It stays there while it prints, and until you come back for what it made:
 * it is only ever on one.
 */
export function benchInUse(save: Save): BenchId | null {
  const running = save.printers.find(({ kind }) => kind === 'travelling')?.job
  return running?.bench ?? save.shelf.find(({ bench }) => bench)?.bench ?? null
}

/** What this printer made last, if nobody has taken it yet and it has not been asked for anything since. */
export function onTheBed(save: Save, printer: Printer): Print | undefined {
  return save.shelf.find(print => print.printer === printer.id)
}
