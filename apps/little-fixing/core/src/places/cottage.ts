import type { Room } from './types'
import { look } from './saying'
import { tiles } from './types'
import { cat, parts } from './uses'

/**
 * Len's front room: a fire, one chair in the middle under the window, the radio on the sill behind it, and as much of
 * the tram as he could carry home.
 */
export const cottage: Room = {
  id: 'cottage',
  area: 'street',
  name: 'Len’s cottage',
  outside: false,
  width: 11,
  height: 8,
  map: [
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
  ],
  things: [
    { id: 'radio-knob', at: tiles(4, -1, 3), tap: tiles(4, -4, 3, 3), use: parts('radio-knob')['radio-knob']! },
    { id: 'cat', at: tiles(1, 1), use: cat.cat! },
    { id: 'fire', at: tiles(0, 0, 3), tap: tiles(0, -4, 3, 4), use: look('Look at the fire', 'One fire, one chair. He’s worked out where all the heat goes, and he sits in it.') },
    {
      id: 'tram-wall',
      at: tiles(8, 0, 3),
      tap: tiles(7, -4, 4, 4),
      use: look('Look at the wall', 'Most of a number 12 tram, on a wall. He says it’s only here until it’s wanted.', { 'tram-lever': 'There’s a clean patch where the bell was. He came in for it, singing.' }),
    },
    {
      id: 'armchair',
      at: [...tiles(3, 2, 3), ...tiles(3, 3), ...tiles(5, 3)],
      use: look('Look at the armchair', 'One armchair. It’s gone the shape of Len. He’s only down as far as the bus tickets.', { 'radio-knob': { nextDay: 'One armchair. There’s a dent on the left, where he leans in for the scores.' } }),
    },
    { id: 'lamp', at: tiles(2, 3), tap: tiles(2, 1, 1, 2), use: look('Look at the lamp', 'A lamp. It’s got a bell push for a switch. You press it, and it’s all aboard.') },
    {
      id: 'jigsaw',
      at: tiles(8, 3, 2),
      use: look('Look at the jigsaw', 'A jigsaw of the tram. There’s one piece missing, right where the lever goes.', { 'tram-lever': { nextDay: 'The jigsaw’s finished. He’d had the piece in his pocket. He was waiting.' } }),
    },
    { id: 'timetables', at: tiles(0, 5), tap: tiles(0, 4), use: look('Look at the timetables', 'Every timetable there’s ever been, tied up in years. He says it’s how you spot a pattern.') },
    {
      id: 'bag',
      at: tiles(7, 7),
      use: look('Look at the bag', 'A tram driver’s bag, by the door. It’s packed. The sandwiches are today’s.'),
      when: save => save.fitted['tram-lever'] === undefined,
    },
    { id: 'tram-stop', at: tiles(9, 7), tap: tiles(8, 5, 3, 2), use: look('Look at the tram stop', 'A tram stop, in a front room. It was going to be thrown out, he says. He looked both ways first.') },
    { id: 'fern', at: tiles(0, 7), tap: tiles(0, 6), use: look('Look at the fern', 'A fern. It’s called Doreen. Len doesn’t know why. It came with the name.') },
  ],
  doors: [{ at: tiles(5, 8), name: 'The high street', to: { room: 'street', entrance: 'from-cottage' } }],
  entrances: { 'from-street': { at: { x: 5, y: 7 }, facing: 'up' } },
  spots: {
    // In the chair.
    'armchair': { at: { x: 4, y: 3 }, facing: 'down' },
    'by-radio-knob': { at: { x: 3, y: 0 }, facing: 'right' },
  },
}
