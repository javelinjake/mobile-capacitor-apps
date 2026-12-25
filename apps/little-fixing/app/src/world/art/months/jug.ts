import type { Month } from '@ld/little-fixing-core'
import type { Brush } from '../paint'
import { dressNow } from '../kit/months'
import { line } from '../kit/shapes'
import { box, picture, PLUM, stamp } from '../paint'

/** Whatever is out, in a jug. Somebody goes round and does them. Nobody has ever caught them at it. */

/** Each is a flower head, what its letters mean, and the colour of what it is on. Heads go at the ends of the stalks. */
interface Bunch {
  heads: readonly (readonly string[])[]
  colours: Readonly<Record<string, string>>
  stalk: string
  /** A leaf between the heads, unless it is all twigs. */
  leaf?: string
}

const GREEN = '#3E8E4E'
const BUNCHES: Record<Exclude<Month, 'May'>, Bunch> = {
  // Roses, more or less.
  June: { heads: [['.PP.', 'PLPD', 'PPDD', '.DD.']], colours: { P: '#F093B4', L: '#FFD6E2', D: '#C4628C' }, stalk: GREEN, leaf: '#48B06E' },
  // Poppies and cornflowers.
  July: { heads: [['RRRR', 'RKKR', '.RR.'], ['B.B.', '.BLB', 'B.B.']], colours: { R: '#E8604E', K: PLUM, B: '#5A78D8', L: '#C7D2FA' }, stalk: '#7FA04A', leaf: '#C9B45A' },
  // Sunflowers. One of them is looking at you.
  August: { heads: [['.YYY.', 'YBBBY', 'YBBBY', 'YBBBY', '.YYY.']], colours: { Y: '#F2B53A', B: '#6A3E26' }, stalk: '#5B8A3C', leaf: '#5B9A3F' },
  // Michaelmas daisies.
  September: { heads: [['.V.V.', 'VVYVV', '.V.V.']], colours: { V: '#A48FE0', Y: '#FFE08A' }, stalk: '#6E8A3E', leaf: '#8A9438' },
  // Beech, on the turn, and staying there.
  October: { heads: [['.O..', 'OOL.', '.OOL', '..R.'], ['..R.', '.RRO', 'RRO.', '.R..']], colours: { O: '#E09A3A', L: '#F2C76A', R: '#BC5628' }, stalk: '#6A4632' },
  // Rose hips.
  November: { heads: [['.K.', 'RLR', 'RRD', '.D.']], colours: { K: '#5B3426', R: '#D9483B', L: '#FFB7A0', D: '#A02F2A' }, stalk: '#6A4632' },
  // Holly.
  December: { heads: [['.G.G', 'GLGG', '.RRG', 'G.R.'], ['G.G.', 'GGLG', 'GRR.', '.R.G']], colours: { G: '#1F6B45', L: '#7FD48E', R: '#E8604E' }, stalk: '#5B3426' },
  // Catkins, and an old bit of ivy.
  January: { heads: [['C', 'c', 'C', 'c'], ['.II', 'IiI', '.I.']], colours: { C: '#D9D29A', c: '#A9A06A', I: '#3E7A5A', i: '#CFE0C4' }, stalk: '#6A4632' },
  // Snowdrops, in the good egg cup’s big brother.
  February: { heads: [['.g.', 'WWW', 'W.W']], colours: { W: '#FFFFFF', g: '#5B9A3F' }, stalk: '#5B9A3F', leaf: '#6FA648' },
  March: { heads: [['Y.Y.Y', '.YOY.', 'YOOOY', '.YOY.']], colours: { Y: '#FFD93D', O: '#F09A2E' }, stalk: GREEN, leaf: '#48B06E' },
  April: { heads: [['R.R', 'RLR', 'RRR', '.R.'], ['Y.Y', 'YWY', 'YYY', '.Y.'], ['P.P', 'PQP', 'PPP', '.P.']], colours: { R: '#E8604E', L: '#FF9A86', Y: '#F2B53A', W: '#FFE98A', P: '#F093B4', Q: '#FFD6E2' }, stalk: GREEN, leaf: '#48B06E' },
}

/** Where the heads are, their middles, and where in the neck of the jug each stalk starts. The back ones first. */
const STALKS = [[4, 5, 7], [13, 4, 9], [9, 3, 8], [6, 8, 7], [12, 8, 9]] as const
const JUG = { wide: 18, tall: 24, neck: 13 }

export function paintJug() {
  const { month } = dressNow()
  return picture(JUG.wide, JUG.tall, (brush) => {
    if (month !== 'May')
      bunch(brush, BUNCHES[month])
    jug(brush)
  })
}

function bunch(brush: Brush, { heads, colours, stalk, leaf }: Bunch) {
  for (const [x, y, neck] of STALKS)
    line(brush, stalk, neck, JUG.neck, x, y)
  if (leaf) {
    for (const [x, y] of [[3, 9], [14, 10], [10, 9]] as const) {
      box(brush, leaf, x, y, 2, 3)
      box(brush, stalk, x + 1, y + 1, 1, 2)
    }
  }
  for (const [index, [x, y]] of STALKS.entries()) {
    const rows = heads[index % heads.length]!
    const [left, top] = [x - Math.floor(rows[0]!.length / 2), Math.max(1, y - Math.floor(rows.length / 2))]
    // A dark edge under each, or a yellow one in front of a yellow one is only yellow.
    stamp(brush, rows, Object.fromEntries(Object.keys(colours).map(letter => [letter, 'rgba(43, 32, 66, 0.55)'])), left, top + 1)
    stamp(brush, rows, colours, left, top)
  }
}

/** Cream enamel with a blue rim, 11 across, and a chip out of it. */
function jug(brush: Brush) {
  for (const [x, y, wide, tall] of [[4, 12, 9, 3], [3, 14, 11, 9], [12, 14, 5, 6]] as const)
    box(brush, PLUM, x, y, wide, tall)
  box(brush, '#8E86A8', 14, 16, 1, 2)
  box(brush, '#4F6FC4', 5, 13, 7, 1)
  box(brush, '#FFF8EA', 4, 15, 9, 7)
  box(brush, '#FFF8EA', 5, 14, 7, 1)
  box(brush, '#D8CDE0', 11, 15, 2, 7)
  box(brush, '#4F6FC4', 4, 18, 9, 1)
  box(brush, PLUM, 6, 21, 1, 1)
}
