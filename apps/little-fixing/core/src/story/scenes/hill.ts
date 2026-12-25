import type { Scene } from '../types'
import { worksParts } from '../parts/works'
import { tell, voice } from '../say'
import { after, all, any, asked, before, couldAsk, not, seen } from '../when'

const bex = voice('Bex')
const ida = voice('Ida')
const pat = voice('Pat')

const KNOB = 'telescope-focus-knob'
const GEAR = 'lens-gear'

/** The note under the door, Ida, and the drawing. */
export const hill: Scene[] = [
  {
    // Nobody can walk up to Ida and be asked, so the note does it.
    id: 'the-note',
    rooms: ['works'],
    cast: ['Bex'],
    when: couldAsk(KNOB),
    says: worksParts[KNOB]!.asks,
    asks: KNOB,
  },
  {
    // The first thing Ida says is about the knob you left at the door: she has already tried it.
    id: 'meeting-ida',
    rooms: ['dome'],
    cast: ['Ida', 'Bex'],
    when: after(KNOB),
    // Not a word about who is up there.
    leads: 'The small door’s open. It goes up the hill',
    says: [
      ida('So that’s what they look like, the rings. Sharp as pins.'),
      ida('You’d better come in. Both of you.'),
      ida('You’ve got tall.'),
      bex('You’ve got a telescope.'),
      ida('I made the last gear in a hurry, and it broke. Everyone was so kind. That was the worst part.'),
      bex('I’d have liked a postcard.'),
      ida('I wrote you one every week. They’re in the drawer. It’s quite a big drawer.'),
    ],
  },
  {
    // "Shall we?" she says, at the lighthouse door, and Ida will not ask for the gear until she has had a few mornings.
    // Before the drawing in this list, or Bex would be in the kitchen when the line says she is up here.
    id: 'the-dark-lens',
    rooms: ['lens-room'],
    cast: ['Bex'],
    when: all(after('lighthouse-door-handle'), before(GEAR), not(asked(GEAR))),
    says: [
      bex('It’s very quiet, for something that size.'),
      bex('I know I said shall we. But it’s Nan’s, this. She should be the one to finish it.'),
      bex('She hurried the last one, so nobody’s hurrying her. She’ll say when. We can wait. We’ve had practice.'),
    ],
    // As true beside the door, where she waits for you to go first, as it is at the top.
    leads: 'Bex wants to see the lens',
  },
  {
    // Not while Bex is wanted at the works or in the dome.
    id: 'the-drawing',
    rooms: ['kitchen'],
    cast: ['Bex'],
    when: all(
      after('tram-lever', 'lantern-clips', 'ticket-machine-gear', 'fair-organ-keys'),
      any(before(KNOB), seen('meeting-ida')),
      not(couldAsk(KNOB)),
    ),
    says: [
      tell('Four torn quarters, on the kitchen table. The edges meet. It’s bigger than the table.'),
      tell('It’s a gear. Along the bottom, the torn words join up: NOT TO BE HURRIED.'),
      bex('Four people kept a bit of that each, all this time. And nobody thought to mention it.'),
    ],
  },
  {
    // After the note, and before Ida has come down.
    id: 'pat-knew',
    with: 'Pat',
    when: all(any(asked(KNOB), after(KNOB)), before('walking-stick-foot')),
    says: [
      pat('I promised I wouldn’t say. I’ve been bursting for twenty-two years.'),
      pat('I send a letter up every month. Nothing comes back down. That’s how I know she’s well.'),
    ],
  },
  {
    id: 'coming-down',
    rooms: ['post-office'],
    cast: ['Ida', 'Pat'],
    when: after('walking-stick-foot'),
    leads: 'Ida’s gone down to Pat’s',
    says: [
      tell('Ida knocks. The door’s already open, but she knocks.'),
      pat('You took your time.'),
      ida('Kettle on?'),
      pat('It’s been on since 2004.'),
    ],
  },
]
