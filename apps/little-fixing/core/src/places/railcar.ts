import type { Room } from './types'
import { look } from './saying'
import { tiles } from './types'

/**
 * The inside of the railcar, seen from the platform side: Arthur at the left with the brake, and seats either side of the
 * way through. Smaller than the tram, and it smells of polish.
 */
export const railcarInside: Room = {
  id: 'railcar',
  area: 'station',
  name: 'The railcar',
  outside: false,
  width: 10,
  height: 4,
  map: [
    '####=##=##',
    '#========#',
    '#========#',
    '##==#=##=#',
  ],
  things: [
    { id: 'notice', at: tiles(2, 0), tap: tiles(2, -4, 1, 4), use: look('Read the notice', '“Please ask the driver to stop if you see anything nice.”') },
    { id: 'window', at: tiles(5, 0, 2), tap: tiles(3, -3, 5, 3), use: look('Look out of the window', 'A field, a wall, a field. You’ve been overtaken by a butterfly.') },
    { id: 'rack', at: tiles(8, 0), tap: tiles(8, -4, 2, 4), use: look('Look at the luggage rack', 'The luggage rack. There’s an umbrella up there from 1989. It’s still a bit damp.') },
    { id: 'sheet', at: tiles(9, 1, 1, 2), tap: tiles(9, 0), use: look('Look at the sheet', 'The sheet it was under, folded very small. Arthur’s keeping it for best.') },
  ],
  // You get off when it stops.
  doors: [],
  entrances: { aboard: { at: { x: 5, y: 1 }, facing: 'up' } },
  spots: { driver: { at: { x: 1, y: 1 }, facing: 'left' } },
}
