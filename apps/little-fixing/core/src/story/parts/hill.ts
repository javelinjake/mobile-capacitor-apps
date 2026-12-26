import type { PartWords } from '../types'
import { tell, voice } from '../say'

const ida = voice('Ida')
const wren = voice('Wren')
const bex = voice('Bex')

/** The observatory and the lighthouse. */
export const hillParts: Record<string, PartWords> = {
  'dome-wheel': {
    thing: 'the dome',
    carry: 'the wheel',
    where: 'at the observatory',
    broken: 'The dome runs on four wheels, and one of them isn’t there. It has stopped at north.',
    notYet: 'There’s plenty to look at in the north for now. The rest of the sky will keep.',
    asks: [ida('The dome sticks at north. I’ve been looking at the same bit of sky for nine years.')],
    waiting: 'It’s the fourth wheel. The other three are very good. I’ve told them so.',
    measured: 'The axle, the wheel and the rim. A quarter of the dome sits on it, every time it turns.',
    fitted: [ida('There. That’s south. I’d forgotten how much of it there is.')],
    mended: 'You push, and the whole sky goes round.',
    cracked: 'The wheel has gone. It stopped at south, at least. South will do for now. Another, please.',
  },
  'star-map-pins': {
    thing: 'the star map',
    carry: 'the pins',
    where: 'at the observatory',
    broken: 'A map of every star there is, on a cork board. There are holes for pins, and no pins.',
    notYet: 'Nobody’s finished counting the holes yet. Pins come after counting.',
    asks: [
      wren('Ida’s got a map with every star on it and I’m allowed to put the pins in.'),
      wren('Forty. I counted.'),
    ],
    waiting: 'The holes are really small. My fingers are quite small, but they’re not callipers. I tried.',
    measured: 'One tiny hole, forty times. It’s kept indoors, out of the weather, which is good for a sky.',
    fitted: [wren('That’s Orion. That’s a dog. That’s one I made up. Ida says it can stay.')],
    mended: 'Orion. A dog. And near the edge, seven pins in the shape of a digger.',
    cracked: 'Some of the pins snapped and we’ve lost the dog. Not a real dog. Can I have some more?',
    watching: ['Ida'],
  },
  'walking-stick-foot': {
    thing: 'the walking stick',
    carry: 'the foot',
    where: 'by Ida’s door',
    broken: 'A walking stick, by the door, with nothing on the end. There’s dust on the handle.',
    notYet: 'It isn’t going anywhere today. It seems quite happy by the door.',
    asks: [
      ida('I don’t go down the hill. It’s steep. Well, that’s what I say.'),
      ida('The foot’s gone on my stick, too.'),
    ],
    waiting: 'It’s by the door. It’s always by the door. That’s rather the point.',
    measured: 'One round stick. It has to grip a steep path, all the way down, with somebody leaning on it.',
    fitted: [
      ida('Hm. That grips. Right. Get my coat before I think about it.'),
      tell('She’s off down the path before you’ve found the second sleeve.'),
    ],
    mended: 'There’s no stick by the door. It’s out.',
    cracked: 'The foot’s worn through. I’ve been up and down twice today. That’s your doing. Another, please.',
  },
  // No sizes: it is the same as the garden gate, and the words say so.
  'lighthouse-door-handle': {
    thing: 'the lighthouse door',
    carry: 'the handle',
    where: 'at the end of the harbour',
    broken: 'A square hole where the handle was. You’ve seen this hole before.',
    asks: [
      bex('The handle’s gone. It’s a square hole. Eight millimetres.'),
      bex('That’s the same as our gate.'),
    ],
    waiting: 'You don’t need to measure it. You’ve got one just like it, at the end of our path.',
    measured: 'The same square hole as the garden gate. The same sun, the same rain, and salt as well.',
    fitted: [bex('Click. Same as the first one. Shall we?')],
    mended: 'It opens. It shuts. It opens again. You know this one.',
    cracked: 'The lighthouse handle’s cracked. It’s the gate one again. You could do it in your sleep.',
  },
  'lens-gear': {
    thing: 'the lens',
    carry: 'the next piece',
    where: 'at the top of the lighthouse',
    broken: 'A ton of glass, not moving. Under it, somebody has swept the bits of a gear into a neat row.',
    asks: [
      ida('It’s in eight pieces because no machine could make it whole.'),
      ida('Last time I wouldn’t say so. So, eight.'),
    ],
    waiting: 'Measure it twice. Then measure it again. I’ll wait. I didn’t, last time.',
    measured: 'The middle, the whole width, and one tooth. It carries a ton of glass, and it turns all night.',
    fitted: [ida('That’s it. That’s the last one. Stand back from the glass.')],
    mended: 'It turns. It isn’t in any hurry.',
    cracked: 'One of the pieces has split. Nobody is to be kind about it. Just print another.',
    watching: ['Len', 'Bex'],
  },
}
