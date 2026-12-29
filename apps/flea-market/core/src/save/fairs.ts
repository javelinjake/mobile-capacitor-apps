import type { SealedDay } from '../day/sealed'
import type { Happened, Move } from '../day/types'
import type { Facing, FairGo, Save } from './save'
import { playDay } from '../day/sealed'
import { FAIR } from '../numbers'
import { isSunday } from '../sunday/theme'

/** How many Sundays are kept. Long enough for one to reach a table after a month with no signal. */
const FAIRS_KEPT = 6

const FRESH_GO: FairGo = { moves: [], facing: null, isPackedUp: false }

/** The first Sunday opened is free, start to finish. */
export const canPlayFair = (save: Save, date: string) => save.unlocked || save.freeFair === null || save.freeFair === date

/** The one go at a Sunday. A second start changes nothing. */
export function fairOpened(save: Save, date: string): Save {
  if (save.fairs[date] || !isSunday(date) || !canPlayFair(save, date))
    return save
  const newest = Object.keys(save.fairs).sort().slice(-(FAIRS_KEPT - 1))
  const kept = Object.fromEntries(newest.map(sunday => [sunday, save.fairs[sunday]!]))
  return {
    ...save,
    freeFair: save.freeFair ?? (save.unlocked ? null : date),
    fairs: { ...kept, [date]: FRESH_GO },
  }
}

const withGo = (save: Save, date: string, change: Partial<FairGo>): Save => ({ ...save, fairs: { ...save.fairs, [date]: { ...save.fairs[date]!, ...change } } })

/** One tap at the fair. `day` is how it stands, from playing the moves so far. */
export function fairTapped(save: Save, date: string, day: SealedDay, move: Move): { save: Save, day: SealedDay, happened: Happened } {
  const go = save.fairs[date]
  if (!go || go.isPackedUp)
    return { save, day, happened: { kind: 'nothing' } }
  // Everybody’s Sunday is the same, so nobody waits longer than anybody else’s customers do.
  const after = playDay(day, move)
  if (after.happened.kind === 'nothing')
    return { save, ...after }
  // Swapping two things back and forth all day would make a list too long to read back.
  if (after.happened.kind === 'moved' && go.moves.length >= FAIR.mostBeforeTidy)
    return { save, day, happened: { kind: 'nothing' } }
  const isOver = after.happened.kind === 'sold' || after.happened.kind === 'gone'
  return { save: withGo(save, date, { moves: [...go.moves, move], facing: isOver ? null : go.facing }), ...after }
}

export const fairFaced = (save: Save, date: string, facing: Facing | null): Save => save.fairs[date] ? withGo(save, date, { facing }) : save

export const fairPackedUp = (save: Save, date: string): Save => save.fairs[date] ? withGo(save, date, { facing: null, isPackedUp: true }) : save
