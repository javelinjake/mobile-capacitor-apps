import type { RoomMonths } from './things'
import { bigTree, bunting, flies, hangs, ice, icicles, lies, lights, perches, stands, strewn, tulipRow } from './things'

/** What grows stops at the wall. Past it there are only the railings, the roofs and the sea. */
const RAIL = { feet: 251 }
const END_RAIL = { feet: 219 }

export const pier: RoomMonths = {
  June: [stands('strawberries', 0, 78), stands('foxgloves', 60, 78), stands('foxgloves', -31, 78), stands('strawberries', 336, 127)],
  July: [stands('parasol', 124, 316), stands('green parasol', 94, 30), stands('green parasol', 340, 127), bunting(130, 236, 220, 6, RAIL), bunting(350, 236, 220, 6, RAIL), bunting(570, 236, 210, 6, RAIL), bunting(788, 204, 94, 3, END_RAIL)],
  August: [stands('ice cream sign', 98, 96), stands('ice cream sign', 344, 127), stands('bucket and spade', 126, 300), stands('parasol', 94, 20), hangs('gull', 300, 42), perches('gull', 420, 241, 13), perches('gull', 640, 241, 13), perches('gull', 870, 210, 13)],
  September: [stands('apple crates', 0, 78), stands('apple crates', 336, 127), lies('conkers', 60, 60), hangs('web', 289, 86), strewn('leaves', 20, 140, 60, 24)],
  October: [stands('pumpkins', 0, 78), stands('pumpkins', 336, 127), stands('toadstools', 66, 76), strewn('leaves', 0, 116, 80, 28), strewn('leaves', 20, 180, 80, 28), strewn('leaves', -30, 40, 80, 24), strewn('leaves', 180, 210, 120, 24), strewn('leaves', 400, 206, 120, 28), strewn('leaves', 640, 200, 100, 24), strewn('leaves', 800, 140, 80, 28)],
  November: [stands('bonfire', -30, 79), stands('leaf heap', 50, 78), stands('logs', 336, 127), strewn('leaves', 0, 120, 70, 24), strewn('leaves', 420, 210, 90, 22), hangs('robin', 228, 88), perches('robin', 500, 241, 13)],
  December: [...bigTree(0, 79), ...lights(130, 236, 220, 6, RAIL), ...lights(350, 236, 220, 6, RAIL), ...lights(570, 236, 210, 6, RAIL), ...lights(788, 204, 94, 3, END_RAIL), ...lights(290, 68, 86, 0, 'floor'), stands('little tree', 60, 78), stands('little tree', 346, 127)],
  January: [stands('snowman', 0, 78), stands('snowman', 340, 127), stands('sledge', 58, 78), icicles(130, 256, 200), icicles(330, 256, 200), icicles(530, 256, 200), icicles(292, 69, 82)],
  February: [stands('snowdrops', 0, 74), stands('snowdrops', 58, 78), stands('snowdrops', -30, 60), hangs('robin', 228, 88), perches('robin', 500, 241, 13), perches('robin', 850, 210, 13), ice(200, 280, 40, 9), ice(620, 290, 34, 8)],
  March: [stands('daffodils', 0, 77), stands('daffodils', 64, 78), stands('daffodils', -30, 78), stands('washing', -6, 38), flies('kite', 480, 330), flies('kite', 850, 60)],
  April: [tulipRow(-30, 79, 62), stands('tulips', 66, 78), stands('yellow umbrella', 336, 127), strewn('petals', -30, 30, 80, 24), strewn('petals', 0, 120, 80, 24), strewn('petals', 200, 206, 100, 26), strewn('petals', 640, 200, 90, 24)],
}
