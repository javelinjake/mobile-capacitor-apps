import type { RoomMonths } from './things'
import { bunting, flies, hangs, icicles, lies, lights, perches, stands, strewn, tulipRow } from './things'

/** The promenade over the wall, the foot of the wall, and the grass at the harbour end. The sand itself is walked on, so it is kept clear. */
const RAIL = { feet: 16 }

export const tideline: RoomMonths = {
  June: [stands('foxgloves', 640, 6), stands('foxgloves', 470, 20), stands('strawberries', 684, 20)],
  July: [stands('windbreak', 90, 62), stands('parasol', 244, 63), stands('blue windbreak', 330, 62), bunting(-40, -2, 236, 6, RAIL), bunting(212, -2, 238, 6, RAIL)],
  August: [stands('ice cream sign', 176, 2), stands('green parasol', 110, 63), stands('parasol', 246, 63), stands('bucket and spade', 340, 62), perches('gull', 100, 16, 13), perches('gull', 330, 16, 13), lies('heat', 60, 120), lies('heat', 520, 120)],
  September: [lies('conkers', 640, 10), stands('apple crates', 60, 2), hangs('web', 440, 26)],
  October: [stands('pumpkins', 60, 2), stands('toadstools', 660, 20), strewn('leaves', -30, -40, 90, 26), strewn('leaves', 290, -36, 90, 26), strewn('leaves', 624, -30, 80, 26)],
  November: [stands('leaf heap', 60, 2), stands('logs', 474, 22), perches('robin', 300, 16, 13), strewn('leaves', 170, -36, 80, 24)],
  December: [...lights(-40, -2, 236, 6, RAIL), ...lights(212, -2, 238, 6, RAIL), stands('little tree', 60, 2), hangs('wreath', 280, 40)],
  January: [icicles(-40, 18, 200), icicles(200, 18, 200), stands('snowman', 246, 62), stands('sledge', 640, 22)],
  February: [stands('snowdrops', 474, 22), stands('snowdrops', 640, 14), stands('snowdrops', 676, -4), perches('robin', 330, 16, 13)],
  March: [stands('daffodils', 474, 24), stands('daffodils', 640, 14), stands('daffodils', 668, -8), flies('kite', 330, 150)],
  April: [stands('tulips', 640, 14), tulipRow(470, 22, 56), stands('yellow umbrella', 110, 62), strewn('petals', 180, -36, 90, 24), strewn('petals', 630, -36, 80, 24)],
}

/**
 * A month does not get this far out by itself: it comes in the boat. What Mags has brought stands along the edge, where the
 * sand is too wet to walk on, or goes on the posts of the old pier.
 */
const POSTS = { feet: 96, second: 28 }

export const sandbank: RoomMonths = {
  June: [stands('deckchairs', 262, 78), stands('bucket and spade', 84, 172)],
  July: [stands('parasol', 104, 78), stands('blue windbreak', 306, 172)],
  August: [stands('ice cream sign', 302, 180), stands('green parasol', 262, 78), lies('heat', 170, 90)],
  September: [stands('apple crates', 306, 172), perches('gull', 309, POSTS.feet, POSTS.second)],
  October: [perches('pumpkin', 311, POSTS.feet, POSTS.second), perches('web', 303, POSTS.feet, 13)],
  November: [stands('logs', 306, 172), perches('robin', 311, POSTS.feet, POSTS.second)],
  December: [stands('little tree', 104, 78), perches('wreath', 324, POSTS.feet, 12)],
  January: [stands('snowman', 104, 78), stands('sledge', 306, 172)],
  February: [stands('windbreak', 306, 172), perches('robin', 311, POSTS.feet, POSTS.second)],
  March: [stands('washing', 92, 78), flies('kite', 330, 60)],
  April: [stands('yellow umbrella', 262, 78), stands('bucket and spade', 84, 172)],
}
