import type { PartWords } from '../types'
import { tell, voice } from '../say'

const bex = voice('Bex')

/** Your place. */
export const homeParts: Record<string, PartWords> = {
  'gate-handle': {
    thing: 'the gate',
    carry: 'the handle',
    where: 'at the end of the path',
    broken: 'A square hole where the handle was.',
    asks: [
      bex('Morning! The handle has come off the garden gate, so nobody can get out. Again.'),
      bex('You’ve got a printer. Go and have a look at it?'),
    ],
    waiting: 'The gate? Down the stairs, out of the front door, and it’s at the end of the path.',
    measured: '8 mm, square. It needs a handle from your printer.',
    fitted: [
      tell('Click. It fits.'),
      bex('And we’re free. Go on. I’ll put the kettle on for when you get back.'),
    ],
    mended: 'It opens. It shuts. It opens again.',
    cracked: 'The gate handle’s cracked. No harm done. Could you print us another?',
  },
  'printer-feet': {
    thing: 'the printer',
    carry: 'the feet',
    where: 'in your room',
    broken: 'Four hard feet on a hard floor. It’s moved an inch to the left since you got here.',
    asks: [bex('Your printer comes through my wall at night. It sounds like a tiny man moving house.')],
    waiting: 'Have a look under it. He was doing the piano last night.',
    measured: 'Four dents in the floor, one under each foot. It wants something soft to stand on.',
    fitted: [bex('Oh, that’s better. The tiny man has unpacked.')],
    mended: 'It hums. You have to put your hand on it to be sure.',
    cracked: 'He’s moving again. I think he’s got a wardrobe this time. Could you do the feet?',
  },
  'shelf-pegs': {
    thing: 'the shelf',
    carry: 'the pegs',
    where: 'in the cupboard in your room',
    broken: 'A cupboard with its shelf at the bottom. The jumpers got there first.',
    asks: [bex('My shelf has let go. All my jumpers are on the floor and I’m pretending it’s a system.')],
    waiting: 'It’s the cupboard in your room. It was mine first. Follow the jumpers.',
    measured: 'A row of little round holes. Nothing in that cupboard has ever been outdoors.',
    fitted: [bex('Look at that. Folded. I give it a week.')],
    mended: 'The shelf is up. The jumpers are folded, in the loosest sense.',
    cracked: 'One of the pegs has gone. It’s a system again. Could I have another set?',
  },
  'shower-bracket': {
    thing: 'the shower',
    carry: 'the bracket',
    where: 'in the bathroom',
    broken: 'The shower head is lying on the taps, looking at the ceiling.',
    asks: [bex('The shower head’s been resting on the taps since March. I’ve been washing sideways.')],
    waiting: 'Stand to the left when you measure it. It knows when you’re there.',
    measured: 'The rail, and the hose. It’s all steam in there twice a day, and never quite dry.',
    fitted: [bex('I stood up straight in there. I’d forgotten what the ceiling looks like.')],
    mended: 'It points at you now. That’s all anybody wants from a shower.',
    cracked: 'The bracket’s given up. I’m sideways again. I’d kept the knack, so no rush.',
  },
}
