import type { Room, Thing } from './types'
import { tiles } from './types'

/** Something to look at. */
function look(id: string, at: Thing['at'], tap: Thing['at'], label: string, says: string[]): Thing {
  return { id, at, tap, use: { kind: 'look', label, says } }
}

/**
 * The inside of the tram, seen from the pavement side: Len at the left with the lever, eight seats facing the way it is
 * going, four along the windows and four along this side, and the way through down the middle. Walk on to a seat with
 * nobody in it and you are sitting down.
 */
export const tramInside: Room = {
  id: 'tram',
  area: 'street',
  name: 'The tram',
  outside: false,
  width: 12,
  height: 4,
  map: [
    '####=#=#=#=#',
    '#==========#',
    '#==========#',
    '##===#=#=#=#',
  ],
  things: [
    look('sign', tiles(2, 0), tiles(2, -4, 1, 4), 'Read the sign', ['“Please do not speak to the driver.” Under it, in pencil: “He will speak to you.”']),
    look('bell', tiles(0, 3, 2), [], 'Look at the bell', ['The bell. Len rings it for corners, gulls, and people he likes.']),
    look('window', tiles(5, 0), tiles(3, -3, 6, 3), 'Look out of the window', ['The whole village, going past. A gull is keeping up. It isn’t trying very hard.']),
    look('advert', tiles(9, 0), tiles(4, -4, 8), 'Read the adverts', ['An advert for a hotel by the sea. It shut in 1989. The breakfast still looks good.']),
    look('cushion', tiles(11, 1, 1, 2), tiles(11, 0), 'Look at the cushion', ['A cushion on the back seat. It’s been keeping the place for somebody since 2004.']),
  ],
  // You get off when it stops.
  doors: [],
  entrances: { aboard: { at: { x: 5, y: 1 }, facing: 'up' } },
  spots: {
    'driver': { at: { x: 1, y: 1 }, facing: 'left' },
    // One behind the other by the window, where they can turn round. A third would be in front of them.
    'rider': { at: { x: 6, y: 0 }, facing: 'right' },
    'rider-2': { at: { x: 8, y: 0 }, facing: 'left' },
    'rider-3': { at: { x: 4, y: 0 }, facing: 'right' },
    // Len, then everybody else on their way home: four by the windows and three on their feet, so you can see all the
    // faces when the light comes round. Nobody stands where the words would cover them.
    'scene-last-tram': { at: { x: 1, y: 1 }, facing: 'left' },
    'scene-last-tram-2': { at: { x: 6, y: 0 }, facing: 'left' },
    'scene-last-tram-3': { at: { x: 8, y: 0 }, facing: 'left' },
    'scene-last-tram-4': { at: { x: 4, y: 0 }, facing: 'left' },
    'scene-last-tram-5': { at: { x: 3, y: 1 }, facing: 'right' },
    'scene-last-tram-6': { at: { x: 10, y: 0 }, facing: 'left' },
    'scene-last-tram-7': { at: { x: 7, y: 1 }, facing: 'up' },
    'scene-last-tram-8': { at: { x: 9, y: 1 }, facing: 'left' },
  },
}
