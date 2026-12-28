import type { RoomMonths } from './things'
import { SHOP } from '../art/street/row'
import { bigTree, bunting, flies, hangs, icicles, lies, lights, stands, strewn, tulipRow } from './things'

/** The green with the sign on it, the lawn behind the post office, the roofs, and the sand past the steps. */
export const street: RoomMonths = {
  June: [stands('strawberries', 354, 160), stands('foxgloves', 306, 160), stands('foxgloves', 2, 52), stands('foxgloves', 392, 90), stands('foxgloves', 338, 48)],
  July: [stands('parasol', 292, 354), stands('blue windbreak', 330, 352), stands('windbreak', 396, 350), bunting(118, 164, 208, 12), bunting(326, 164, 208, 12), lies('heat', 30, 232), lies('heat', 210, 262), lies('heat', 560, 236)],
  August: [stands('ice cream sign', 284, 362), stands('green parasol', 318, 356), stands('tall sunflowers', 372, 92), stands('bucket and spade', 364, 350), hangs('gull', 205, 62), hangs('gull', 480, 32), hangs('gull', 40, 330)],
  September: [stands('apple crates', 354, 160), lies('conkers', 14, 50), lies('conkers', 356, 150), hangs('web', 273, 116), hangs('web', 708, 100), stands('apple crates', 22, 56)],
  October: [stands('pumpkins', 354, 160), stands('pumpkins', 306, 160), strewn('leaves', 0, 162, 110, 26), strewn('leaves', 226, 176, 110, 28), strewn('leaves', 400, 162, 110, 26), strewn('leaves', 550, 180, 100, 24), strewn('leaves', 350, 132, 60, 24), strewn('leaves', 320, 276, 110, 28), strewn('leaves', 80, 280, 100, 28)],
  November: [stands('bonfire', 288, 360), stands('leaf heap', 354, 160), stands('logs', 20, 56), strewn('leaves', 226, 176, 90, 22), strewn('leaves', 420, 164, 90, 20), hangs('robin', 402, 322)],
  December: [...bigTree(366, 92, false), ...lights(-2, 98, 92, 0, 'floor'), ...lights(118, 160, 208, 14), ...lights(326, 160, 208, 14), ...lights(535, 81, 98, 0, { feet: SHOP.feet }), hangs('wreath', 177, 149), hangs('wreath', 289, 132), hangs('wreath', 464, 149), stands('little tree', 306, 160)],
  // No sledge, unlike everywhere else: the one outside the flats has a runner missing, and is the only one you should look at.
  January: [hangs('robin', 402, 322), icicles(-2, 99, 92), icicles(159, 86, 106), icicles(271, 95, 80), icicles(415, 49, 114), icicles(535, 82, 98, { feet: SHOP.feet }), stands('snowman', 294, 362)],
  February: [stands('snowdrops', 353, 158), stands('snowdrops', 382, 160), stands('snowdrops', 6, 46), stands('snowdrops', 30, 58), stands('snowdrops', 308, 160), hangs('robin', 402, 322)],
  March: [stands('daffodils', 354, 159), stands('daffodils', 388, 160), stands('daffodils', 312, 160), stands('daffodils', 376, 90), stands('washing', 6, 62), flies('kite', 560, 396)],
  April: [stands('tulips', 354, 159), stands('tulips', 388, 160), tulipRow(306, 160, 40), stands('yellow umbrella', 294, 358), strewn('petals', 10, 168, 90, 22), strewn('petals', 300, 172, 100, 24), strewn('petals', 560, 176, 80, 22), strewn('petals', 6, 36, 70, 20)],
}
