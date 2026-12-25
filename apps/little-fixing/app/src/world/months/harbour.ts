import type { MonthThing, RoomMonths } from './things'
import { bobs } from '../places/harbour-helpers'
import { bigTree, flies, hangs, ice, icicles, lies, lights, perches, stands, strewn, tulipRow } from './things'

/** Mags's idea, for a boat that is not hers. */
const treeAfloat: MonthThing = { ...perches('little tree', 430, 208, 16), at: moment => ({ x: 0, y: bobs(1.5, 0.6)(moment).y - 16 }) }

/** The grass over the road, the strip by the steps, the two buildings, and what is on the water. */
export const harbour: RoomMonths = {
  June: [stands('foxgloves', -31, 300), stands('foxgloves', -31, 224), stands('strawberries', 108, 484), stands('foxgloves', 304, 484), stands('foxgloves', 392, 484), stands('foxgloves', 620, 484)],
  July: [stands('deckchairs', 390, 484), stands('green parasol', 108, 484), stands('paddling pool', 306, 480), stands('deckchairs', 610, 484), stands('parasol', 648, 484), lies('heat', 40, 388), lies('heat', 300, 384), lies('heat', 560, 388)],
  August: [stands('ice cream sign', 112, 484), stands('tall sunflowers', 306, 488), stands('tall sunflowers', 624, 488), stands('green parasol', 388, 484), hangs('gull', 50, 36), hangs('gull', 100, 36), perches('gull', 582, 300, 58)],
  September: [stands('apple crates', 104, 482), stands('apple crates', 610, 482), lies('conkers', 306, 486), lies('conkers', 392, 482), hangs('web', 15, 56), hangs('web', 146, 58)],
  October: [stands('pumpkins', 104, 482), stands('pumpkins', 612, 482), stands('toadstools', 396, 480), stands('leaf heap', 304, 486), strewn('leaves', 40, 402, 130, 28), strewn('leaves', 240, 408, 120, 22), strewn('leaves', 440, 402, 120, 28), strewn('leaves', 640, 408, 110, 22), strewn('leaves', -6, 316, 40, 20)],
  November: [stands('bonfire', 98, 496), stands('leaf heap', 304, 486), stands('logs', 612, 482), strewn('leaves', 250, 408, 100, 22), strewn('leaves', 640, 408, 90, 22), perches('robin', 29, 318, 13)],
  December: [...bigTree(102, 494), ...lights(14, 60, 116, 0, 'floor'), ...lights(142, 63, 100, 0, 'floor'), hangs('wreath', 97, 112), hangs('wreath', 161, 114), treeAfloat, stands('little tree', 310, 484), stands('little tree', 620, 484)],
  January: [stands('snowman', 106, 484), stands('sledge', 306, 484), icicles(14, 61, 116), icicles(142, 64, 100), icicles(206, 250, 80), stands('snowman', 616, 484)],
  February: [stands('snowdrops', -30, 280), stands('snowdrops', 104, 474), stands('snowdrops', 306, 482), stands('snowdrops', 390, 474), stands('snowdrops', 606, 482), ice(66, 224, 46, 11), ice(118, 214, 30, 8), ice(330, 190, 34, 8), perches('robin', 29, 318, 13)],
  March: [stands('daffodils', -30, 300), stands('daffodils', -30, 226), stands('daffodils', 108, 480), stands('daffodils', 310, 484), stands('daffodils', 392, 480), stands('washing', 600, 486), flies('kite', 380, 60)],
  April: [tulipRow(102, 478, 48), tulipRow(302, 480, 48), stands('tulips', -30, 300), stands('tulips', 392, 480), stands('umbrella', 616, 484), strewn('petals', 240, 408, 110, 22), strewn('petals', 40, 402, 100, 26)],
}
