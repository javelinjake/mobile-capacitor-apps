import type { Brush } from '../../paint'
import { bag, cake, mugs, paintPartyTable, urn } from '../../kit/big-days'
import { roundThing } from '../../kit/shapes'
import { box, CORAL, outlined, PLUM } from '../../paint'

/** Mending Morning as it stands on the pavement: broken things on one table, and tea and cake on the other. */

/** The tin of odd screws, which has one more in it than it should. */
function tin(brush: Brush, x: number, y: number) {
  outlined(brush, '#4F8FCB', x, y - 5, 10, 8)
  roundThing(brush, '#C9CED8', x, y - 7, 10, 5)
  box(brush, PLUM, x + 3, y - 5, 1, 1)
  box(brush, PLUM, x + 6, y - 6, 1, 1)
}

/** Len’s. By the end of a bad morning there is not much of it left. */
function roll(brush: Brush, x: number, y: number) {
  roundThing(brush, '#E6D3A0', x, y - 6, 10, 9)
  roundThing(brush, CORAL, x + 3, y - 3, 4, 4)
}

export const paintBagsOut = (wide: number) => paintPartyTable(wide, { up: 14, things: [[4, tin], [19, bag('#C98A4E')], [34, bag('#8B83B0')], [49, bag('#7FA66A')], [66, roll]] })
/** Everybody has gone home with theirs, and somebody has put their mug down. */
export const paintAllMended = (wide: number) => paintPartyTable(wide, { up: 14, things: [[4, tin], [24, mugs], [66, roll]] })
export const paintTeaTable = (wide: number) => paintPartyTable(wide, { up: 20, things: [[3, urn], [19, cake]] })
