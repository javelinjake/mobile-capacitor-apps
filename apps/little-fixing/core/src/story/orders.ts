import type { Box } from '../rules/types'

/** What comes with a box that somebody has ordered. Only ever add to the end of the list, or one still in the book changes hands. */
export interface OrderNote {
  from: string
  /** In their own words, to be shown in quotation marks. */
  note?: string
}

export const orderNotes: OrderNote[] = [
  { from: 'Someone in Leeds' },
  { from: 'A café, for the lot' },
  { from: 'A woman in Hull', note: 'For my sister.' },
  { from: 'A man in Fife', note: 'All lost down a settee, again.' },
  { from: 'A different man in Fife', note: 'They’re not in the settee. We’ve looked.' },
  { from: 'A school in Wigan', note: 'Thirty children would like to know how you did it.' },
  { from: 'Someone on a narrowboat', note: 'Leave it at the lock. Any lock.' },
  { from: 'A couple in Truro', note: 'He says he didn’t sit on them.' },
  { from: 'A museum in Derby', note: 'There was a sign. Somebody touched everything.' },
  { from: 'A grandad in Swansea', note: 'It’s for her birthday. She’s 41.' },
  { from: 'A hotel in Skegness', note: 'Room nine has asked very politely.' },
  { from: 'Someone on the fourth floor', note: 'Please don’t ring. The baby’s asleep. So am I.' },
  { from: 'A vet in Kendal', note: 'A dog ate the last ones. The dog’s fine.' },
  { from: 'A student in Leicester', note: 'My flatmate doesn’t know they’re broken yet.' },
  { from: 'Two brothers in Cork', note: 'Please put both our names on it, in the same size letters.' },
  { from: 'A choir in Merthyr', note: 'Ours squeak. It’s a lovely squeak, but it’s flat.' },
  { from: 'A man in a hurry', note: 'No rush.' },
  { from: 'A library in Dundee', note: 'Quietly, please.' },
  { from: 'A farm near Penrith', note: 'Could they be bigger? If not, that’s fine.' },
  { from: 'Someone else in Leeds', note: 'A person in Leeds told me about you.' },
  { from: 'A lighthouse in Norway', note: 'We’ve got the light. It’s everything else.' },
  { from: 'A nan in Rochdale', note: 'My grandson says you’re not a real shop.' },
  { from: 'A shop in Whitby', note: 'We tried tape. We tried a lot of tape.' },
  { from: 'Someone who grew up here', note: 'Is it still windy? I hope it’s still windy.' },
]

/** A box carries a roll, and this is who it lands on. */
export function noteFor({ note }: Pick<Box, 'note'>): OrderNote {
  return orderNotes[note % orderNotes.length]!
}
