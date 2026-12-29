import type { Happened, Move, Sale } from '../day/types'
import type { Facing, Night, Save } from './save'
import { toPence } from '../day/prices'
import { playDay, startDay, unseal } from '../day/sealed'
import { FREE_JOBS, JOBS } from '../goods/jobs'
import { keyOf } from '../goods/things'
import { bestSale } from '../sunday/fair'

/** Opens the stall for the day, or carries on with it. `anyNumber` is only used the very first time. */
export function stallOpened(save: Save, anyNumber: number): Save {
  if (save.today || save.night)
    return save
  const game = save.game || anyNumber
  const { day: number, jobsDone, board, unlocked: isUnlocked } = save
  const today = startDay({ game, number, jobsDone, board, isUnlocked })
  return withFound({ ...save, game, today, facing: null })
}

/** Writes down anything on the stall that has not been on it before. */
function withFound(save: Save): Save {
  const known = new Set(save.found)
  const fresh = unseal(save.today!).board.filter(held => held !== null).map(keyOf).filter(key => !known.has(key))
  return fresh.length > 0 ? { ...save, found: [...save.found, ...new Set(fresh)] } : save
}

function withSale(save: Save, { who, thing, price }: Sale): Save {
  const key = keyOf(thing)
  return {
    ...save,
    soldTo: { ...save.soldTo, [who]: (save.soldTo[who] ?? 0) + 1 },
    mostPaid: { ...save.mostPaid, [who]: Math.max(price, save.mostPaid[who] ?? 0) },
    soldOf: { ...save.soldOf, [key]: (save.soldOf[key] ?? 0) + 1 },
    best: price > (save.best[key]?.price ?? 0) ? { ...save.best, [key]: { price, who } } : save.best,
  }
}

/** One tap at the stall, and everything the phone should remember about it. */
export function tapped(save: Save, move: Move): { save: Save, happened: Happened } {
  if (!save.today)
    return { save, happened: { kind: 'nothing' } }
  const { day: today, happened } = playDay(save.today, move, { nobodyLeaves: save.settings.nobodyLeaves })
  if (happened.kind === 'nothing')
    return { save, happened }
  const isOver = happened.kind === 'sold' || happened.kind === 'gone'
  const after = withFound({ ...save, today, facing: isOver ? null : save.facing, hasMade: save.hasMade || happened.kind === 'made' })
  return { save: happened.kind === 'sold' ? withSale(after, happened.sale) : after, happened }
}

export const faced = (save: Save, facing: Facing | null): Save => save.facing === facing ? save : { ...save, facing }

/** Shuts the stall. The takings go in the pot, and what is left stays where it is. */
export function packedUp(save: Save): Save {
  if (!save.today)
    return save
  const { number, sold, walked, takings, board } = unseal(save.today)
  const best = bestSale(sold)
  const night: Night = {
    day: number,
    sales: sold.length,
    walked,
    best: best && { who: best.who, thing: keyOf(best.thing), price: best.price },
    takings,
  }
  return { ...save, pot: toPence(save.pot + takings), board, today: null, facing: null, night }
}

export const nextJob = ({ jobsDone }: Pick<Save, 'jobsDone'>) => JOBS[jobsDone] ?? null

/** The next job comes with the purchase, and it has not been bought. */
export const needsUnlock = ({ jobsDone, unlocked }: Pick<Save, 'jobsDone' | 'unlocked'>) => !unlocked && jobsDone >= FREE_JOBS && jobsDone < JOBS.length

export function canDoNextJob(save: Save): boolean {
  const job = nextJob(save)
  return job !== null && save.pot >= job.cost && !needsUnlock(save) && save.today === null
}

/** Pays for the next job. The twelfth opens the doors. */
export function jobPaidFor(save: Save): Save {
  if (!canDoNextJob(save))
    return save
  const jobsDone = save.jobsDone + 1
  return {
    ...save,
    jobsDone,
    pot: toPence(save.pot - nextJob(save)!.cost),
    openedOn: jobsDone === JOBS.length ? (save.night?.day ?? save.day) : save.openedOn,
  }
}

export const morningCame = (save: Save): Save => save.night ? { ...save, night: null, day: save.day + 1 } : save

export const unlock = (save: Save): Save => save.unlocked ? save : { ...save, unlocked: true }

/** Every sale there has ever been. */
export const allSales = ({ soldTo }: Pick<Save, 'soldTo'>) => Object.values(soldTo).reduce((sum, count) => sum + count, 0)
