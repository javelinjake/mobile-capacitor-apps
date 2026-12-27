import type { Looks, Says } from '../../mistakes/types'
import { voice } from '../../say'

const dev = voice('Dev')
const noor = voice('Noor')
const wren = voice('Wren')

/** What there is to see on each of the eight, for everything that can go wrong with it. */
export const looks: Record<string, Looks> = {
  'shutter-slats': { droops: 'The slats have begun to sag. When it’s shut, there’s a thin smile of light across the middle.' },
  'shutter-handle': {
    droops: 'The handle’s gone soft. You turn it, and it thinks about it, and then the shutter goes clack.',
    backwards: 'Open is shut, and shut is open. The light still says what it’s told. It just says it the other way out.',
  },
  'code-wheel': {
    'droops': 'The code wheel’s drooping. It looks like a pancake that knows the alphabet.',
    'sticks-out': 'There’s a bit sticking out of the wheel, beside the Q. You could hang your hat on Q.',
  },
  'chart-clips': {
    'droops': 'The clips are sagging. The chart’s got one corner up already, like somebody listening.',
    'too-tight': 'The clips squeak, and there’s a mallet beside the chart. It’s sitting on Norway.',
    'too-loose': 'The clips rattle. When it blows, the whole sea taps its foot.',
  },
  'pump-flap': {
    'droops': 'The flap’s drooping. The pump still pumps. It’s just stopped enjoying it.',
    'too-tight': 'The flap squeaks at every stroke, and there’s a mallet beside it. It sounds like a very wet mouse.',
  },
  'fog-horn-reed': {
    droops: 'The reed’s begun to droop. The horn’s gone down a note, and it wasn’t high to begin with.',
    snapped: 'The reed’s tied up with string. The horn does two notes at once now. It’s nearly a tune.',
  },
  'mooring-ring': {
    droops: 'The ring’s begun to sag. It’s more of an egg, now. Boats don’t mind what shape it is.',
    snapped: 'The ring’s been bound up with string, by somebody who knows about knots.',
  },
  'skerry-handle': { droops: 'It’s across the water, on a gate. You’re told that it’s doing very well.' },
}

/** What they say when it goes wrong while they are looking at it. */
export const says: Record<string, Says> = {
  'code-wheel': { 'sticks-out': dev('There’s a bit sticking out beside the Q. That’s all right. Nobody’s going to say anything with a Q in it.') },
  'fog-horn-reed': { snapped: wren('It snapped! It’s all right! I tied it up with string, and now it does TWO notes!') },
  'mooring-ring': { snapped: noor('It’s snapped. I’ve bound it with string, and I’ve written down which knot. It’ll hold a small boat.') },
}
