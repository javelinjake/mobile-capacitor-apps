import type { Brush } from '../paint'
import { line, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, PLUM, YELLOW } from '../paint'

/**
 * A tiny one of every place that has been put right, for the village that comes up to your ankles. Each is 11 wide and
 * stands on `feet`, no more than 13 tall. Another village or chapter adds its own with a line at the end of `TINY`, by
 * the name it has in the core’s `rules/small-village.ts`. One that has no line here is a small white house.
 */
type Draw = (brush: Brush, x: number, feet: number) => void

/** A wall, a roof over it, and a door. */
function house(wall: string, roof: string, door = PLUM, tall = 6): Draw {
  return (brush, x, feet) => {
    outlined(brush, wall, x + 1, feet - tall, 9, tall)
    for (let row = 0; row < 4; row++) {
      box(brush, PLUM, x + 3 - row, feet - tall - 4 + row, 5 + row * 2, 1)
      if (row > 0)
        box(brush, roof, x + 4 - row, feet - tall - 4 + row, 3 + row * 2, 1)
    }
    box(brush, door, x + 5, feet - 3, 2, 3)
  }
}

function tower(stripes: readonly string[], cap: string): Draw {
  return (brush, x, feet) => {
    outlined(brush, stripes[0]!, x + 3, feet - 10, 6, 10)
    for (const [index, colour] of stripes.entries())
      box(brush, colour, x + 4, feet - 9 + index * 3, 4, 3)
    box(brush, PLUM, x + 3, feet - 13, 6, 3)
    box(brush, cap, x + 4, feet - 12, 4, 2)
  }
}

const wheel: Draw = (brush, x, feet) => {
  box(brush, PLUM, x + 5, feet - 6, 1, 6)
  roundThing(brush, '#7DB2E0', x, feet - 13, 11, 11)
  line(brush, '#FFFFFF', x + 5, feet - 12, x + 5, feet - 4)
  line(brush, '#FFFFFF', x + 1, feet - 8, x + 9, feet - 8)
  box(brush, CORAL, x + 4, feet - 9, 3, 3)
}

const works: Draw = (brush, x, feet) => {
  outlined(brush, '#B5534A', x, feet - 7, 11, 7)
  outlined(brush, '#7E2B30', x + 7, feet - 13, 3, 8)
  for (const pane of [2, 5, 8])
    box(brush, YELLOW, x + pane, feet - 5, 1, 2)
}

const dome: Draw = (brush, x, feet) => {
  roundThing(brush, '#C9CED8', x + 1, feet - 11, 9, 9)
  outlined(brush, '#FFF3DC', x, feet - 6, 11, 6)
  line(brush, YELLOW, x + 6, feet - 10, x + 9, feet - 13)
}

const greenhouse: Draw = (brush, x, feet) => {
  outlined(brush, '#D3EEF6', x + 1, feet - 7, 9, 7)
  box(brush, PLUM, x + 3, feet - 9, 5, 2)
  box(brush, '#48B06E', x + 2, feet - 3, 7, 2)
  box(brush, CORAL, x + 4, feet - 4, 1, 1)
  box(brush, CORAL, x + 7, feet - 4, 1, 1)
}

const station: Draw = (brush, x, feet) => {
  house('#FFF3DC', '#2B8C7E', '#33456E', 6)(brush, x, feet)
  roundThing(brush, '#FFFFFF', x + 3, feet - 9, 5, 5)
  box(brush, PLUM, x + 5, feet - 7, 1, 1)
}

/** The mill, and its wheel in the stream. */
const mill: Draw = (brush, x, feet) => {
  house('#C9CED8', '#7A4A33', PLUM, 7)(brush, x + 1, feet)
  roundThing(brush, '#B98F3E', x, feet - 7, 7, 7)
  line(brush, PLUM, x + 3, feet - 6, x + 3, feet - 2)
  line(brush, PLUM, x + 1, feet - 4, x + 5, feet - 4)
  box(brush, '#3FA3C4', x, feet - 1, 6, 1)
}

/** Up on its legs, and no two of them the same. */
const onStilts: Draw = (brush, x, feet) => {
  house('#FFF3DC', '#4F8FCB', CORAL, 5)(brush, x, feet - 4)
  for (const [leg, tall] of [[2, 4], [5, 3], [8, 4]] as const)
    box(brush, PLUM, x + leg, feet - 4, 1, tall)
}

const TINY: Record<string, Draw> = {
  'home': house('#FFF3DC', CORAL, '#2B9C8F'),
  'street': house('#CFE0C8', '#2B8C7E', CORAL),
  'harbour': tower([CORAL, '#FFF8EA', CORAL], YELLOW),
  'allotments': greenhouse,
  'pier': wheel,
  'station': station,
  'works': works,
  'hill': dome,
  'much-rattling': house('#E6C9A0', '#7A4A33', '#4F8FCB', 7),
  'nether-creak': mill,
  'great-wobbling': onStilts,
  'other-light': tower(['#FFFFFF', '#33456E', '#FFFFFF'], '#5BE0A0'),
}
const ANOTHER = house('#FFFFFF', '#8B83B0')

export const paintTiny = (brush: Brush, id: string, x: number, feet: number) => (TINY[id] ?? ANOTHER)(brush, x, feet)
/** The ones with a drawing of their own. A test asks for the rest. */
export const drawnTiny = Object.keys(TINY)
