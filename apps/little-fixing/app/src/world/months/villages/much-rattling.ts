import type { RoomMonths } from '../things'
import type { VillageMonths } from './types'
import { bigTree, bunting, flies, hangs, icicles, lies, lights, perches, stands, strewn, tulipRow } from '../things'

/**
 * Under the arches at both ends, along the foot of the wall, and on the near bank of the brook, which are the only bits of
 * the lane that nobody walks on. The bulbs and the bunting go from one lamp post to the other.
 */
const lane: RoomMonths = {
  June: [stands('strawberries', 594, 96), stands('foxgloves', 433, 96), stands('foxgloves', 88, 208), stands('foxgloves', 330, 208), stands('foxgloves', 536, 208)],
  July: [bunting(168, 100, 288, 16), bunting(-56, 100, 224, 13), stands('parasol', 594, 96), stands('deckchairs', 326, 208), lies('heat', 214, 152), lies('heat', 470, 146), lies('heat', 20, 270)],
  // The pool is Bea's. It has never once been still.
  August: [stands('ice cream sign', 436, 96), stands('paddling pool', 322, 208), stands('tall sunflowers', 86, 208), stands('tall sunflowers', 540, 208), hangs('gull', 246, 3), hangs('gull', 560, -80)],
  September: [stands('apple crates', 594, 96), stands('apple crates', 326, 208), lies('conkers', 640, 224), lies('conkers', -44, 230), hangs('web', 194, 53), stands('toadstools', 98, 208)],
  October: [stands('pumpkins', 594, 96), stands('pumpkins', 324, 208), stands('toadstools', 98, 208), strewn('leaves', 20, 134, 110, 28), strewn('leaves', 260, 148, 110, 24), strewn('leaves', 520, 132, 110, 28), strewn('leaves', 20, 246, 100, 28), strewn('leaves', 530, 240, 90, 28), strewn('leaves', 160, 330, 110, 20)],
  November: [stands('bonfire', 632, 270), stands('leaf heap', 322, 208), stands('logs', 592, 96), strewn('leaves', 20, 134, 90, 24), strewn('leaves', 520, 132, 90, 24), strewn('leaves', 160, 330, 90, 20), hangs('robin', 420, 182)],
  December: [...bigTree(594, 96), ...lights(168, 100, 288, 15), ...lights(-56, 100, 224, 12), ...lights(456, 100, 240, 12), ...lights(192, 37, 128, 0, 'floor'), hangs('wreath', 242, 88), perches('wreath', 384, 96, 9), stands('little tree', 436, 96), stands('little tree', 540, 208)],
  January: [stands('snowman', 326, 208), stands('sledge', 94, 208), icicles(190, 36, 132), hangs('robin', 420, 182)],
  February: [stands('snowdrops', 432, 95), stands('snowdrops', 88, 207), stands('snowdrops', 306, 207), stands('snowdrops', 340, 208), stands('snowdrops', 536, 207), stands('snowdrops', 60, 292), hangs('robin', 420, 182)],
  March: [stands('daffodils', 435, 96), stands('daffodils', 92, 208), stands('daffodils', 310, 208), stands('daffodils', 440, 208), stands('daffodils', 540, 208), stands('daffodils', 240, 292), stands('daffodils', 560, 292), flies('kite', 560, 120)],
  April: [tulipRow(300, 208, 160), stands('tulips', 437, 96), stands('tulips', 94, 208), stands('lamb', 478, 74), stands('lamb', 522, 60), stands('yellow umbrella', 594, 96), strewn('petals', 20, 134, 100, 22), strewn('petals', 540, 214, 90, 24), strewn('petals', 160, 330, 100, 20)],
}

export const muchRattling: VillageMonths<'much-rattling' | 'tea-room'> = {
  brings: { 'much-rattling': lane },
  jugs: { 'tea-room': { x: 9, feet: 1, up: 17 } },
  kept: { 'much-rattling': ['railcar', 'table'] },
  sheltered: { 'much-rattling': ['cat', 'sheep', 'duck', 'hour-hand', 'minute-hand', 'foot', 'name', 'notices', 'milk', 'sign'] },
}
