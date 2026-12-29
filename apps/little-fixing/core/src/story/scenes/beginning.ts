import type { Scene } from '../types'
import type { When } from '../when'
import { pounds } from '../../money'
import { whyNotGear } from '../../rules/buying'
import { village } from '../../rules/village'
import { capital, inWords } from '../../words'
import { homeParts } from '../parts/home'
import { voice } from '../say'
import { after, all, before, hasTicket, not, seen } from '../when'

const bex = voice('Bex')
const len = voice('Len')

/** What a backpack costs and holds, from the table, so what Bex says is what Pat charges. */
const { costs } = village.gear.find(({ id }) => id === 'backpack')!
const holds = village.rules.carrying.backpack!
const couldBuyABackpack: When = (theVillage, save) => save.canCarry === 1 && whyNotGear(theVillage, save, 'backpack') === null

/** The first morning, the backpack, and Len’s ticket. */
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
    // As soon as you have the money, the next time you are home. It is at the bottom of Pat’s list, where nobody looks.
    id: 'bex-backpack',
    rooms: ['kitchen', 'garden'],
    with: 'Bex',
    when: all(after('gate-handle'), couldBuyABackpack),
    says: [
      bex(`You could buy yourself a backpack now. Pat’s got one, ${pounds(costs)}. Right at the bottom of the list.`),
      bex(`${capital(inWords(holds))} things in one go. That’s ${inWords(holds - 1)} fewer times I hear that gate.`),
    ],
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
