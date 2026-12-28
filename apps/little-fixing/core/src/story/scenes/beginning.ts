import type { Scene } from '../types'
import { homeParts } from '../parts/home'
import { voice } from '../say'
import { after, all, before, hasTicket, not, seen } from '../when'

const len = voice('Len')

/** The first morning, and Len’s ticket. */
export const beginning: Scene[] = [
  {
    // The same words as asking, because it is her asking: the gate goes in the notebook as she says them.
    id: 'first-morning',
    rooms: ['bedroom'],
    cast: ['Bex'],
    when: all((_, save) => save.day === 1, before('gate-handle')),
    says: homeParts['gate-handle']!.asks,
    asks: 'gate-handle',
  },
  {
    id: 'len-ticket',
    rooms: ['street'],
    with: 'Len',
    when: all(after('tram-lever'), not(hasTicket)),
    says: [
      len('You’ll want a ticket. I only do the one sort. It’s for everywhere, and it’s for good.'),
      len('If they build something new past the harbour, it’ll still be good. I shan’t want another penny.'),
      len('No hurry. I’ve waited twenty-two years to drive this. I can do Thursday.'),
    ],
    opens: { kind: 'ticket' },
  },
  {
    // You said not today.
    id: 'len-pocket',
    with: 'Len',
    when: all(seen('len-ticket'), not(hasTicket)),
    says: [
      len('Not today. Right you are. It’s in my pocket.'),
      len('It won’t go off, a ticket. I’ve had sandwiches go off. Never a ticket.'),
    ],
  },
  {
    id: 'len-aboard',
    rooms: ['street'],
    with: 'Len',
    when: all(after('tram-lever'), hasTicket),
    says: [
      len('That’s you, then. For good. Sit where you like.'),
      len('I sit at the front. That’s not a rule. I’m just driving.'),
    ],
  },
]
