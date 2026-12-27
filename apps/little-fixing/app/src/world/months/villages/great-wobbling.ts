import type { RoomMonths } from '../things'
import type { VillageMonths } from './types'
import { bigTree, bunting, flies, hangs, ice, icicles, lies, lights, stands, strewn, tulipRow } from '../things'

/** On the hill, behind the decks and between the things that stand along the back of them. Nothing on the decks is safe there for a whole month. */
const platform: RoomMonths = {
  June: [stands('foxgloves', 224, 84), stands('foxgloves', 440, 62), stands('foxgloves', 666, 72), lies('heat', 60, 60)],
  July: [bunting(264, 30, 160, 9, 'floor'), stands('foxgloves', 440, 62), stands('parasol', 446, 90), lies('heat', 470, 30)],
  August: [bunting(264, 30, 160, 9, 'floor'), stands('tall sunflowers', 438, 86), stands('tall sunflowers', 662, 82), lies('heat', 60, 60)],
  September: [stands('apple crates', 214, 88), lies('conkers', 446, 80), hangs('web', 266, 60)],
  October: [stands('pumpkins', 434, 88), stands('toadstools', 660, 78), strewn('leaves', 214, 50, 60, 30), strewn('leaves', 432, 30, 60, 30), strewn('leaves', 640, 50, 70, 30)],
  November: [stands('logs', 434, 86), stands('leaf heap', 652, 84), strewn('leaves', 432, 30, 60, 26), hangs('robin', 336, 30)],
  // One either side, so that it stays as it is.
  December: [...bigTree(432, 88), stands('little tree', 218, 86), ...lights(264, 36, 160, 0, 'floor'), hangs('wreath', 338, 66)],
  January: [stands('snowman', 440, 86), icicles(264, 44, 160), stands('sledge', 658, 78), hangs('robin', 336, 30)],
  February: [stands('snowdrops', 218, 84), stands('snowdrops', 440, 86), stands('snowdrops', 466, 60), stands('snowdrops', 664, 78), hangs('robin', 336, 30)],
  March: [stands('daffodils', 218, 84), stands('daffodils', 440, 86), stands('daffodils', 664, 78), flies('kite', 470, -10)],
  April: [tulipRow(430, 84, 60), stands('tulips', 218, 84), stands('lamb', 470, 20), stands('lamb', 90, 30), stands('lamb', 112, 18)],
}

/** Off both ends of the rock, and flat on it. */
const top: RoomMonths = {
  June: [stands('foxgloves', 434, 126), lies('heat', 190, 170)],
  July: [bunting(28, 46, 72, 6, 'floor'), stands('foxgloves', 434, 126), lies('heat', 190, 170)],
  August: [stands('bucket and spade', 432, 150), hangs('gull', 58, 20), lies('heat', 190, 170)],
  September: [stands('toadstools', 430, 150), hangs('web', 32, 60)],
  October: [stands('pumpkin', 432, 150), stands('toadstools', -34, 150), strewn('leaves', 110, 206, 90, 16)],
  November: [stands('logs', 428, 128), hangs('robin', 58, 21)],
  December: [stands('little tree', 432, 128), ...lights(28, 48, 72, 0, 'floor'), hangs('robin', 58, 21)],
  January: [stands('snowman', 428, 130), icicles(28, 50, 72), ice(130, 124, 40, 12)],
  February: [stands('snowdrops', 432, 128), stands('snowdrops', -30, 150), hangs('robin', 58, 21)],
  March: [stands('daffodils', 432, 128), flies('kite', 250, 30)],
  // It has come up for the view.
  April: [stands('tulips', 432, 128), stands('lamb', -38, 150), stands('lamb', 440, 160)],
}

export const greatWobbling: VillageMonths<'great-wobbling' | 'spirit-level' | 'top-station'> = {
  brings: { 'great-wobbling': platform, 'top-station': top },
  jugs: { 'spirit-level': { x: 146, feet: 18.1, up: 24 } },
  // Painted, or rubber, or full of green water with one bubble in it.
  kept: { 'great-wobbling': ['railcar', 'name', 'level', 'menu', 'pea-table', 'wobbly-table', 'wheels'] },
  // Hanging, or under something, or somebody, or up to its knees in cloud.
  sheltered: {
    'great-wobbling': ['cat', 'goat', 'wheels', 'stilts', 'braces', ...Array.from({ length: 5 }, (_, index) => `cloud-${index}`), ...Array.from({ length: 5 }, (_, index) => `lantern-${index}`), 'name', 'shovel', 'level', 'bubble', 'menu', 'pea', 'rope-208', 'rope-448', 'car', 'car-front', 'strap', 'windsock'],
    'top-station': ['car', 'car-front', 'chough', 'ski-lift', 'far-beam', 'top-sign'],
  },
}
