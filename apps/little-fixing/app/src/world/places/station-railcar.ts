import type { Moment, Sprite } from './types'
import { railcarRuns } from '@ld/little-fixing-core'
import { paintRailcar, paintRailcarLit, paintSheeted } from '../art/railcar/outside'

/** Arthur’s railcar on its bit of siding, on the near side of the yard: under a sheet, and then out from under it. */

const at = { x: 551, feet: 203 }
const isBeside = ({ you }: Pick<Moment, 'you'>) => you.y >= 7 && you.y <= 10 && you.x >= 33 && you.x <= 40

export const railcar: Sprite[] = [
  {
    name: 'railcar',
    layer: 'floor',
    ...at,
    looks: { sheeted: paintSheeted, shut: () => paintRailcar(false), open: () => paintRailcar(true) },
    now: moment => !railcarRuns(moment.save) ? 'sheeted' : isBeside(moment) ? 'open' : 'shut',
  },
  { name: 'railcar-lit', ...at, isLit: true, looks: { lit: paintRailcarLit }, now: ({ save }) => railcarRuns(save) ? 'lit' : null },
]
