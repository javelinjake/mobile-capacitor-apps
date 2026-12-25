import type { RoomMonths } from './things'
import { flies, icicles, lights, perches, stands, strewn } from './things'

/** Both sides of the hill, the banks between the terraces, and Ida's front wall. */
const DOME = { feet: 146 }

export const observatory: RoomMonths = {
  June: [stands('strawberries', -10, 186), stands('foxgloves', 76, 240), stands('foxgloves', 244, 240), stands('foxgloves', 456, 270), stands('foxgloves', 230, 336), stands('foxgloves', 120, 336)],
  July: [stands('green parasol', -4, 160), stands('deckchairs', -8, 188), stands('blue windbreak', 456, 270), stands('foxgloves', 120, 336)],
  August: [stands('tall sunflowers', -8, 186), stands('ice cream sign', 446, 150), stands('tall sunflowers', 140, 336), stands('tall sunflowers', 244, 240), perches('gull', 218, 146, 96)],
  September: [stands('apple crates', -10, 184), stands('toadstools', 130, 334), stands('toadstools', 460, 260), stands('toadstools', 250, 236), perches('web', 288, 157, 6)],
  October: [stands('pumpkins', -10, 184), stands('toadstools', 130, 334), stands('toadstools', 460, 260), strewn('leaves', 98, 92, 80, 22), strewn('leaves', 286, 94, 80, 22), strewn('leaves', 190, 154, 80, 26), strewn('leaves', 80, 180, 80, 24)],
  November: [stands('bonfire', 130, 335), stands('logs', -10, 184), stands('leaf heap', 446, 262), strewn('leaves', 98, 92, 70, 20), strewn('leaves', 286, 94, 70, 20), perches('robin', 60, 351, 28)],
  December: [stands('little tree', 170, 146.1), ...lights(166, 117, 116, 0, DOME), perches('wreath', 216, 146, 13), stands('little tree', 262, 146.1), perches('robin', 60, 351, 28)],
  January: [stands('snowman', -6, 186), stands('snowman', 456, 262), stands('sledge', 80, 238), icicles(164, 117, 120, DOME), perches('robin', 60, 351, 28)],
  February: [stands('snowdrops', -8, 176), stands('snowdrops', 80, 236), stands('snowdrops', 244, 238), stands('snowdrops', 130, 334), stands('snowdrops', 456, 250), perches('robin', 60, 351, 28)],
  March: [stands('daffodils', -4, 184), stands('daffodils', 80, 236), stands('daffodils', 246, 238), stands('daffodils', 130, 334), stands('daffodils', 236, 334), stands('daffodils', 456, 256), flies('kite', 320, 40)],
  April: [stands('lamb', -14, 262), stands('lamb', 6, 186), stands('lamb', -28, 288), stands('lamb', 446, 190), stands('lamb', 452, 270), stands('lamb', 468, 262), stands('tulips', 80, 236), stands('tulips', 130, 334), stands('yellow umbrella', 240, 240), strewn('petals', 98, 92, 80, 20), strewn('petals', 286, 94, 80, 20)],
}
