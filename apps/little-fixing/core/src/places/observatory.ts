import type { Room } from './types'
import { weatherIs } from '../story/when'
import { allYear, look, rather } from './saying'
import { tiles } from './types'
import { cat, parts } from './uses'

/**
 * The hill. The path comes in at the bottom left with the village a long way below it, and winds up two banks: past the
 * sheep, and then past Ida's leeks to her door. The sky starts just behind the dome.
 */
export const observatory: Room = {
  id: 'observatory',
  area: 'observatory',
  name: 'The hill',
  outside: true,
  width: 28,
  height: 28,
  map: [
    '############################',
    '############################',
    '############################',
    '############################',
    '############################',
    '############################',
    '##,,,,,,,,########,,,,,,,,##',
    '##,,,,,,,,########,,,,,,,###',
    '##,,,,,,,,###,,###,,,,,,,,##',
    '##,,,,,,,,,,,..,,,,,,,,,,,##',
    '##,,,,,,,,,,,..,,,,,,,,,,,##',
    '##,,,,,,,......,,,,,,,,,,,##',
    '##,,,,,,,......,,,,,,,,,#,##',
    '#########..#################',
    '#########..#################',
    '##,,,,,,,..,,##,,,,,,,,,,,##',
    '##,,,,,,,..........,,,,,####',
    '##,,,,,,,..........,,,,,,,##',
    '##,,,,,,,,,,,,,,,..,,,,,,,##',
    '#################..#########',
    '#################..#########',
    '##,,,,,,,,,,,,,,,..,,,,,,,##',
    '##,,...............,,#,,,,##',
    '##,,...............,,,##,,##',
    '##,,..,,,,,,,,,,,,,,,,,,,,##',
    '##,,..,#####################',
    '####..######################',
    '####..######################',
  ],
  things: [
    { id: 'walking-stick-foot', at: tiles(15, 8), tap: tiles(15, 7), use: parts('walking-stick-foot')['walking-stick-foot']! },
    { id: 'bench', at: tiles(22, 7, 3), tap: tiles(22, 5, 3, 2), use: { kind: 'bench', bench: 'observatory' } },
    { id: 'seat', at: [...tiles(18, 9), ...tiles(20, 9)], tap: tiles(18, 8, 3), use: look('Look at the seat', 'A seat for two. One cushion’s worn flat. The other’s still in its wrapper.', { 'walking-stick-foot': { nextDay: 'A seat for two. They’ve both been sat on. The wrapper’s been folded up and kept.' } }) },
    { id: 'window', at: tiles(11, 8), tap: tiles(11, 7), use: look('Look in the window', 'A lamp, a pan of soup, and somebody’s glasses, on top of somebody’s other glasses.') },
    { id: 'weathercock', at: tiles(8, 8), tap: tiles(8, 6, 1, 2), use: look('Look at the weathercock', 'A weathercock. It’s stopped at north as well. That’s friendship, that is.', { 'dome-wheel': 'It goes round now, whenever it likes. It’s a bit giddy. It’s got nine years of wind to catch up on.' }) },
    { id: 'washing', at: tiles(3, 6, 4), tap: tiles(3, 4, 4, 2), use: allYear(look('Look at the washing', 'A sheet, a jumper and three odd socks. They get more wind up here than they know what to do with.'), rather(weatherIs('rain', 'fog', 'snow'), 'A sheet, a jumper and three odd socks. They were very nearly dry.')) },
    { id: 'leeks', at: tiles(3, 8, 5, 2), tap: tiles(3, 7, 5), use: look('Look at the vegetables', 'Leeks, onions, carrots. It’s a soup that hasn’t met yet.') },
    { id: 'sheep', at: tiles(4, 16), tap: tiles(4, 15), use: look('Look at the sheep', 'A sheep. It’s looking at you as if you’ve come about the job.') },
    { id: 'cat', at: tiles(5, 16), tap: tiles(5, 15), use: cat.cat! },
    { id: 'rock', at: tiles(12, 18, 2), use: look('Look at the rock', 'A rock with a sheep behind it. The sheep thinks it’s hidden. It’s been there since this morning.') },
    { id: 'milestone', at: tiles(19, 18), use: look('Read the milestone', 'There aren’t any miles on it. It just says “SLOWLY”.') },
    { id: 'stump', at: tiles(22, 17), use: look('Look at the stump', 'A tree stump, with a cup of tea on it. It’s stone cold. So’s the stump.') },
    { id: 'letterbox', at: tiles(3, 21), tap: tiles(3, 20), use: look('Look in the letterbox', '“I. MARLOW.” It’s empty. The hinge has been oiled. Somebody reads every one of these.') },
    { id: 'molehills', at: tiles(11, 21, 4), use: look('Look at the molehills', 'Four molehills in a dead straight line. Somebody up here’s been a good influence.') },
    { id: 'plate', at: tiles(12, 24, 2), use: look('Read the brass plate', 'A brass plate, to say what you’re looking at. “The village.” “The sea.” “More sea.”', { 'lens-gear': { nextDay: '“The village.” “The sea.” “More sea.” Somebody’s scratched in “AND THE LIGHT”, with a nail.' } }) },
  ],
  doors: [
    { at: tiles(4, 28, 2), tap: tiles(4, 27, 2), name: 'The path down', to: { room: 'works', entrance: 'from-observatory' } },
    { at: tiles(13, 8, 2), tap: tiles(13, 7, 2), name: 'The observatory', to: { room: 'dome', entrance: 'from-observatory' } },
  ],
  entrances: {
    'from-works': { at: { x: 4, y: 25 }, facing: 'up' },
    'from-dome': { at: { x: 13, y: 9 }, facing: 'down' },
  },
  spots: {
    // On the seat, in the middle of it, looking out.
    'bench': { at: { x: 19, y: 9 }, facing: 'down' },
    'by-walking-stick-foot': { at: { x: 16, y: 9 }, facing: 'left' },
  },
}
