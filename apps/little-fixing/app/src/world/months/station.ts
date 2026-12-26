import type { RoomMonths } from './things'
import { bigTree, hangs, icicles, lies, lights, perches, stands, strewn, tulipRow } from './things'

/** The grass inside the gate, the bit with HELLO on it, the roofs, and the line on a hot day. */
export const station: RoomMonths = {
  June: [stands('strawberries', -36, 214), stands('foxgloves', -34, 180), stands('foxgloves', 238, 288), stands('foxgloves', 306, 290), stands('foxgloves', 470, 400), stands('foxgloves', 250, 400)],
  July: [stands('deckchairs', -38, 212), stands('green parasol', 240, 288), stands('paddling pool', -40, 236), lies('heat', 110, 334), lies('heat', 450, 238), lies('heat', 590, 236)],
  August: [stands('ice cream sign', -30, 214), stands('tall sunflowers', 236, 290), stands('tall sunflowers', 300, 290), stands('tall sunflowers', 480, 400), hangs('gull', 620, -50), perches('gull', 398, 298, 74)],
  September: [stands('apple crates', -34, 206), stands('apple crates', 300, 286), lies('conkers', -36, 226), lies('conkers', 250, 284), hangs('web', 536, 26), hangs('web', 676, 26), strewn('leaves', 150, 130, 80, 22)],
  October: [stands('pumpkins', -36, 206), stands('pumpkins', 284, 288), stands('toadstools', 246, 286), stands('leaf heap', -38, 238), strewn('leaves', 130, 146, 110, 26), strewn('leaves', 290, 120, 110, 26), strewn('leaves', 56, 200, 50, 40), strewn('leaves', 80, 324, 110, 26), strewn('leaves', 560, 296, 110, 28)],
  November: [stands('leaf heap', -38, 204), stands('logs', -36, 236), stands('bonfire', 260, 290), strewn('leaves', 130, 146, 90, 22), strewn('leaves', 80, 324, 90, 22), hangs('robin', 240, 260)],
  December: [...bigTree(-36, 226), ...lights(106, -20, 334, 0, 'floor'), ...lights(536, -30, 168, 0, 'floor'), stands('little tree', 244, 288), stands('little tree', 330, 288), hangs('robin', 300, 260)],
  January: [stands('snowman', 240, 288), stands('sledge', 296, 288), stands('snowman', -36, 236), icicles(104, -17, 336), icicles(536, -28, 168), hangs('robin', 300, 260)],
  February: [stands('snowdrops', 4, 198), stands('snowdrops', -38, 190), stands('snowdrops', -36, 226), stands('snowdrops', 238, 284), stands('snowdrops', 300, 288), stands('snowdrops', 470, 398), hangs('robin', 260, 260)],
  March: [stands('daffodils', 6, 200), stands('daffodils', -36, 186), stands('daffodils', 238, 286), stands('daffodils', 274, 288), stands('daffodils', 312, 286), stands('daffodils', 470, 400), stands('washing', -42, 236)],
  April: [stands('tulips', 6, 200), tulipRow(238, 288, 98), stands('tulips', -36, 186), stands('umbrella', -38, 226), stands('tulips', 470, 400), strewn('petals', 56, 200, 50, 40), strewn('petals', 130, 146, 100, 22), strewn('petals', 460, 118, 70, 22)],
}
