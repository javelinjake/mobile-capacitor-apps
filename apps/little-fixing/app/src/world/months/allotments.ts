import type { RoomMonths } from './things'
import { bigTree, bunting, hangs, ice, icicles, lights, perches, stands, strewn, tulipRow } from './things'

/** By the station gate, along the hedges, under the apple tree, and in front of the fence at the bottom. */
export const allotments: RoomMonths = {
  June: [stands('strawberries', 246, 56), stands('foxgloves', 356, 56), stands('foxgloves', 12, 150), stands('foxgloves', 116, 508), stands('foxgloves', 300, 508), stands('foxgloves', 470, 508)],
  July: [stands('parasol', 250, 56), stands('deckchairs', 352, 56), bunting(86, 482, 156, 5, { feet: 496 }), bunting(242, 482, 156, 5, { feet: 496 }), bunting(398, 482, 156, 5, { feet: 496 })],
  August: [stands('ice cream sign', 258, 56), stands('tall sunflowers', 352, 56), stands('tall sunflowers', 10, 154), stands('tall sunflowers', 180, 508), stands('tall sunflowers', 420, 508)],
  September: [stands('apple crates', 586, 208), stands('apple crates', 250, 56), hangs('web', 82, 236), hangs('web', 232, 118), stands('toadstools', 18, 462), strewn('leaves', 560, 200, 70, 24)],
  October: [stands('pumpkins', 248, 56), stands('pumpkins', 352, 56), stands('toadstools', 18, 462), strewn('leaves', 150, 156, 110, 26), strewn('leaves', 326, 78, 110, 26), strewn('leaves', 546, 200, 80, 26), strewn('leaves', 320, 364, 130, 28), strewn('leaves', 50, 372, 100, 26), strewn('leaves', 400, 316, 110, 26)],
  November: [stands('bonfire', 194, 446), stands('leaf heap', 352, 56), stands('logs', 246, 56), strewn('leaves', 326, 78, 90, 22), strewn('leaves', 546, 200, 70, 24), perches('robin', 306, 496, 14)],
  December: [...bigTree(240, 56), ...lights(128, 214, 64, 0, 'floor'), ...lights(34, 106, 108, 0, 'floor'), stands('little tree', 354, 56), perches('robin', 306, 496, 14)],
  January: [stands('snowman', 354, 56), stands('sledge', 254, 56), icicles(34, 107, 108), icicles(128, 214, 64), perches('robin', 306, 496, 14)],
  February: [stands('snowdrops', 248, 54), stands('snowdrops', 352, 54), stands('snowdrops', 14, 462), stands('snowdrops', 592, 478), stands('snowdrops', 200, 508), stands('snowdrops', 460, 508), ice(420, 350, 32, 9), ice(300, 322, 26, 8)],
  March: [stands('daffodils', 256, 55), stands('daffodils', 354, 55), stands('daffodils', 16, 130), stands('daffodils', 14, 462), stands('daffodils', 594, 478), stands('daffodils', 300, 508), stands('washing', 172, 54)],
  April: [tulipRow(196, 56, 88), tulipRow(354, 56, 70), stands('tulips', 594, 478), stands('yellow umbrella', 10, 462), strewn('petals', 552, 200, 76, 26), strewn('petals', 326, 78, 90, 22), strewn('petals', 150, 156, 90, 22)],
}
