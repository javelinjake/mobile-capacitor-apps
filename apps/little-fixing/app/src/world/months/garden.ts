import type { RoomMonths } from './things'
import { hangs, icicles, lies, lights, stands, strewn, tulipRow } from './things'

/** Round your house: on the grass at each side, along the lane, and on the beach over the railings. */
export const garden: RoomMonths = {
  June: [stands('foxgloves', 8, 150), stands('foxgloves', 96, 186), stands('foxgloves', 326, 178), stands('foxgloves', 380, 186), stands('strawberries', 40, 188)],
  July: [stands('paddling pool', 40, 176), stands('windbreak', 30, 285), stands('parasol', 356, 178), stands('bucket and spade', 296, 284), lies('heat', 20, 236), lies('heat', 236, 238)],
  August: [stands('tall sunflowers', 324, 186), stands('tall sunflowers', 88, 184), stands('bucket and spade', 60, 284), stands('blue windbreak', 250, 285), hangs('gull', 34, 263), hangs('gull', 370, 263)],
  September: [stands('apple crates', 326, 186), stands('apple crates', 34, 168), lies('conkers', 72, 118), lies('conkers', 366, 100), hangs('web', 162, 66), hangs('web', 130, 134)],
  October: [stands('pumpkins', 326, 186), stands('toadstools', 100, 180), stands('leaf heap', 26, 180), strewn('leaves', 148, 120, 56, 24), strewn('leaves', 238, 150, 60, 24), strewn('leaves', 310, 198, 106, 14), strewn('leaves', 2, 208, 130, 24), strewn('leaves', 176, 226, 90, 24)],
  November: [stands('leaf heap', 40, 182), stands('logs', 326, 184), stands('leaf heap', 366, 158), strewn('leaves', 0, 208, 90, 18), hangs('robin', 176, 180)],
  December: [...lights(162, 36, 108, 0, 'floor'), ...lights(271, 72, 44, 0, 'floor'), hangs('wreath', 209, 101), stands('little tree', 326, 186), stands('little tree', 102, 186), hangs('robin', 262, 180)],
  January: [stands('snowman', 52, 180), stands('sledge', 96, 184), icicles(162, 37, 108), icicles(271, 73, 44), hangs('robin', 176, 180)],
  February: [stands('snowdrops', 14, 142), stands('snowdrops', 62, 176), stands('snowdrops', 90, 146), stands('snowdrops', 326, 150), stands('snowdrops', 368, 180), hangs('robin', 176, 180)],
  March: [stands('daffodils', 10, 146), stands('daffodils', 98, 186), stands('daffodils', 326, 156), stands('daffodils', 372, 186), stands('daffodils', 330, 188), stands('washing', 26, 178)],
  April: [stands('tulips', 98, 150), stands('tulips', 14, 150), tulipRow(324, 186, 82), stands('umbrella', 56, 182), strewn('petals', 6, 104, 80, 20), strewn('petals', 326, 114, 80, 18), strewn('petals', 150, 132, 50, 20)],
}
