import type { clocksGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { clocksGame as game } from '@ld/little-fixing-core'
import { INK } from '../../icons/ink'
import { write } from '../../kit/letters'
import { roundThing } from '../../kit/shapes'
import { box, CREAM, outlined, PLUM, shade, stamp } from '../../paint'

/** Arthur’s list, as far as anybody can remember it: a drawing for each clock that you have been to, and a question mark for the rest. */

const PICTURES: Record<clocksGame.ClockId, readonly string[]> = {
  'kitchen': ['CCCCCCCCCCC', 'CnnnnnnnnnC', 'CnYnYnnYYnC', 'CnnnnnnnnnC', 'CCCCCCCCCCC', 'CRCCRCCRCCC', 'CCCCCCCCCCC', 'CddddddddCC', 'CdYYYYYYdCC', 'CddddddddCC', 'CCCCCCCCCCC'],
  'post-office': ['....eee....', '..eeWWWee..', '.eWWWWWWWe.', '.eWWWnWWWe.', 'eWWWWnWWWWe', 'eWWWWnRRRWe', 'eWWWWWWWWWe', '.eWWWWWWWe.', '.eWWWWWWWe.', '..eeWWWee..', '....eee....'],
  'cafe': ['.....g.....', '....ggg....', '...ggngg...', '..ggsYsgg..', '.ggggggggg.', '..ZZZZZZZ..', '..ZWWWWWZ..', '..ZWWnnWZ..', '..ZWWWWWZ..', '..ZZZZZZZ..', '...m...m...'],
  'flats': ['.Y.Y...Y.Y.', '.RRR...TTT.', 'RWWWR.TWWWT', 'RWnWR.TWnWT', '.RRR...TTT.', '...........', '.Y.Y...Y.Y.', '.YYY...QQQ.', 'YYcYY.QWWWQ', 'YYcYY.QWnWQ', '.YYY...QQQ.'],
  'allotments': ['...........', '.....i.....', '.....ii....', '.....iii...', '..wWWiiiWw.', '.WWWWWvvWWW', '.wWWWWWWvWw', '...wwwww...', '...Wwwwc...', '...Wwwwc...', '..WWwwwcc..'],
  'station': ['bbbbbbbbbbb', 'b.........b', 'bWW.W.WWWsb', 'bnW.n.WnWsb', 'bWW.W.WnWsb', 'bWn.n.WnWsb', 'bWW.W.WWWsb', 'b.........b', 'bbbbbbbbbbb', '.b.......b.', '.b.......b.'],
  'works': ['.Y.......Y.', 'YYY.ccc.YYY', '.YBBBBBBBY.', '.BBWWWWWBB.', '.BWWWnWWWB.', '.BWWWnWWWB.', '.BWWWnnnWB.', '.BWWWWWWWB.', '.BBWWWWWBB.', '..BBBBBBB..', '..d.....d..'],
  'arcade': ['..nnnnnnn..', '..nOOOOOn..', '.vnOEEEOnv.', 'vvnOnEEOnvv', 'v.nOEnEOn.v', '..nOEEEOn..', '..nOOOOOn..', '..nnnYnnn..', '..nnYYYnn..', '..nnnYnnn..', '..nnnnnnn..'],
  'harbour': ['...bbbbb...', '..bWWWWWb..', '.bWWWWWWWb.', 'bWWWWWWWWWb', 'bWWWWRWWWWb', 'bIIIRIIIIIb', 'bBBRBBBBBBb', 'bBBBBBBBBBb', '.bBBBBBBBb.', '..bBBBBBb..', '...bbbbb...'],
}

export const LIST = { width: 116, height: 100 }
const CELL = { width: 35, height: 27 }

/** The board he has, with the clip, the paper, and the pencil on a string. Top left at `x`, `y`. */
export function paintList(brush: Brush, x: number, y: number, put: readonly string[], arthurs: readonly string[]) {
  shade(brush, x + 4, y + 9, LIST.width, LIST.height - 5)
  outlined(brush, '#A2683A', x, y + 4, LIST.width, LIST.height - 4)
  outlined(brush, CREAM, x + 4, y + 10, LIST.width - 8, LIST.height - 14)
  outlined(brush, '#C9CED8', x + LIST.width / 2 - 14, y, 28, 9)
  box(brush, '#EEF2F6', x + LIST.width / 2 - 12, y + 1, 24, 2)
  game.CLOCKS.forEach(({ id }, index) => {
    const left = x + 6 + index % 3 * CELL.width
    const top = y + 14 + Math.floor(index / 3) * CELL.height
    write(brush, `${index + 1}`, left + 1, top + 2, '#8B83B0')
    if (!put.includes(id) && !arthurs.includes(id)) {
      write(brush, '?', left + 15, top + 8, '#A79FC4')
      box(brush, '#D8C9AC', left + 7, top + 20, 22, 1)
      return
    }
    // The ones he is seeing to himself are only pencilled in.
    brush.globalAlpha = put.includes(id) ? 1 : 0.35
    stamp(brush, PICTURES[id], { ...INK, n: PLUM }, left + 8, top + 6)
    brush.globalAlpha = 1
    if (put.includes(id))
      tick(brush, left + 21, top + 8)
  })
  if (put.includes(game.EXTRA.id)) {
    roundThing(brush, '#F2B53A', x + LIST.width - 24, y - 2, 24, 13)
    write(brush, '+ 1', x + LIST.width - 18, y + 2, PLUM)
  }
}

function tick(brush: Brush, x: number, y: number) {
  for (const [across, down] of [[0, 4], [1, 5], [2, 6], [3, 5], [4, 4], [5, 3], [6, 2], [7, 1], [8, 0]] as const)
    box(brush, '#2F8A57', x + across, y + down, 2, 2)
}
