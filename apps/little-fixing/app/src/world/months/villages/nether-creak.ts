import type { RoomMonths } from '../things'
import type { VillageMonths } from './types'
import { bigTree, bunting, flies, hangs, icicles, lies, lights, stands, strewn, tulipRow } from '../things'

/**
 * On the top bank of the pond, along the bottom one between the frogs and the path, and at the far ends of both yards:
 * the bits of Nether Creak that nobody walks on. Whatever goes across the water goes over the ferry.
 */
const pond: RoomMonths = {
  June: [stands('foxgloves', 252, 62), stands('foxgloves', 384, 50), stands('foxgloves', 670, 150), hangs('gull', 556, -44), lies('heat', 300, 150)],
  July: [bunting(226, 128, 236, 22), stands('foxgloves', 670, 150), lies('heat', 290, 130), lies('heat', 330, 236), hangs('gull', 170, 12)],
  // Jory's towel, on the wrong side of the line.
  August: [bunting(226, 128, 236, 22), stands('tall sunflowers', 664, 120), stands('tall sunflowers', -16, 210), hangs('gull', 556, -44), lies('heat', 300, 150)],
  September: [stands('apple crates', 664, 122), lies('conkers', 72, 382), lies('conkers', 440, 384), hangs('web', 126, 62)],
  October: [stands('pumpkins', 664, 124), stands('toadstools', -20, 212), strewn('leaves', 24, 216, 120, 30), strewn('leaves', 500, 216, 100, 30), strewn('leaves', 210, 326, 90, 22), strewn('leaves', 520, 326, 110, 22)],
  November: [stands('logs', 664, 122), stands('leaf heap', -36, 214), strewn('leaves', 24, 216, 100, 26), strewn('leaves', 520, 326, 100, 22), hangs('robin', 180, 12)],
  December: [...bigTree(666, 142), ...lights(226, 128, 236, 22), ...lights(500, -8, 146, 0, 'floor'), hangs('wreath', 565, 90), stands('little tree', -10, 212)],
  January: [stands('snowman', -30, 214), icicles(502, -6, 140), icicles(142, 55, 86), hangs('robin', 180, 12)],
  February: [stands('snowdrops', 668, 150), stands('snowdrops', 672, 206), stands('snowdrops', -18, 214), stands('snowdrops', 260, 58), hangs('robin', 180, 12)],
  March: [stands('daffodils', 670, 150), stands('daffodils', 672, 210), stands('daffodils', -18, 214), stands('daffodils', 250, 60), stands('daffodils', 386, 52), flies('kite', 560, 210)],
  April: [tulipRow(664, 124, 64), stands('tulips', -18, 214), stands('lamb', 56, -8), stands('lamb', 100, -20), strewn('petals', 24, 216, 100, 26), strewn('petals', 500, 216, 100, 26)],
}

export const netherCreak: VillageMonths<'nether-creak' | 'mill' | 'ferry-house'> = {
  brings: { 'nether-creak': pond },
  jugs: { 'mill': { x: 66, feet: 80.1, up: 15 }, 'ferry-house': { x: 72, feet: 18.1, up: 40 } },
  // Painted, all of it, whatever the grass is doing.
  kept: { 'nether-creak': ['railcar', 'frogs', 'boat', 'whirligig', 'roundabout', 'winder', 'flag', 'shutter', 'name'] },
  // In the water, under a roof, or on something that will not stand still.
  sheltered: { 'nether-creak': ['cat', 'goose', 'water', 'frogs', 'rope', 'ferry', 'gangplank', 'rowing', 'wheel', 'pit', 'flag', 'name', 'shutter', 'whirligig', 'roundabout'] },
}
