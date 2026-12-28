import type { Brush } from '../paint'
import { PLASTICS } from '../kit/colours'
import { grass } from '../kit/ground'
import { hangs } from '../kit/shapes'
import { box, CORAL, outlined, picture, shade } from '../paint'
import { pegsRound, pile } from './pegs'
import { paintTiny } from './tiny'

/** The village, very small, 48 by 48: grass and a street in a low frame, and a tiny one of everywhere that is finished. */
export const SMALL_VILLAGE = { wide: 50, tall: 50 }
const [LIGHT, MAIN] = PLASTICS.PLA
const TOP = 14
/** How many stand in a row, and how many rows. Past that they stand closer. */
const ROWS = 3

function ground(brush: Brush) {
  shade(brush, 1, 45, 48, 5)
  outlined(brush, MAIN, 0, TOP, 48, 33)
  box(brush, LIGHT, 1, TOP + 1, 46, 1)
  grass(brush, 3, TOP + 3, 42, 27)
  // The street, and a corner of the sea.
  for (let x = 3; x < 45; x++)
    box(brush, '#E8D3A6', x, TOP + 11 + hangs((x - 3) / 42, 1), 1, 2)
  for (let x = 3; x < 45; x++)
    box(brush, '#E8D3A6', x, TOP + 20 + hangs((x - 3) / 42, 1), 1, 2)
  box(brush, '#3FA3C4', 3, TOP + 28, 42, 2)
  box(brush, '#D3EEF6', 9, TOP + 28, 5, 1)
  box(brush, '#D3EEF6', 29, TOP + 29, 6, 1)
}

/** You, made out of a peg. On the step of the first house, or down at the bottom by the sea. */
const YOU: Record<string, [number, number]> = { step: [13, TOP + 12], sea: [36, TOP + 28] }
function tinyYou(brush: Brush, [x, feet]: [number, number]) {
  outlined(brush, CORAL, x, feet - 5, 4, 5)
  outlined(brush, '#F3C9A0', x, feet - 8, 4, 4)
  box(brush, '#7A4A33', x + 1, feet - 7, 2, 1)
}

/** `done/home/street…`: the names of whatever is on it, in the order they stand. `done:sea/home…` has you on it too. */
export function paintSmallVillage(look: string) {
  const [how, ...names] = look.split('/')
  const [stage, you] = how!.split(':')
  return picture(SMALL_VILLAGE.wide, SMALL_VILLAGE.tall, (brush) => {
    if (stage === 'pegs') {
      pegsRound(brush, 0, TOP + 2, 48, 23)
      return
    }
    ground(brush)
    if (stage === 'half') {
      pile(brush, 25, TOP + 15, PLASTICS.PLA)
      return
    }
    const each = Math.max(4, Math.ceil(names.length / ROWS))
    const apart = Math.min(11, Math.floor(33 / Math.max(1, each - 1)))
    for (const [index, name] of names.entries())
      paintTiny(brush, name, 3 + (index % each) * apart, TOP + 11 + Math.floor(index / each) * 9)
    if (you)
      tinyYou(brush, YOU[you]!)
  })
}
