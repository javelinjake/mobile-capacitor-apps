import type { Meter } from '../types'
import type { FactId } from './facts'

export const ENDING_IDS = [
  'residents-empty',
  'residents-full',
  'budget-empty',
  'budget-full',
  'echo-empty',
  'echo-full',
  'ducks-leave',
  'ducks-majority',
  'full-year',
  'dot-relieved',
  'sea-now',
  'admiral',
  'kev-chair',
  'blue-party',
  'olive-better',
  'mr-june',
  'no-record',
  'manor-annexed',
  'cathedral',
  'clamped',
  'honorary-duck',
  'point-of-order',
] as const

export type EndingId = typeof ENDING_IDS[number]

export interface Ending {
  id: EndingId
  title: string
  /** On the dismissal page. */
  text: string
  /** What brought it about, once it has been found. */
  cause: string
  /** All the endings page says until then. */
  hint: string
  /** Rubber-stamped across the page. */
  stamp: string
}

/** The two endings each meter has: one when it is empty, one when it is full. */
export const METER_ENDINGS: Record<Meter, { empty: EndingId, full: EndingId }> = {
  residents: { empty: 'residents-empty', full: 'residents-full' },
  budget: { empty: 'budget-empty', full: 'budget-full' },
  echo: { empty: 'echo-empty', full: 'echo-full' },
  ducks: { empty: 'ducks-leave', full: 'ducks-majority' },
}

/** Pairs of by-laws that can’t both be true. Mr Rook notices. */
export const CONTRADICTIONS: [FactId, FactId][] = [
  ['silent-bells', 'loud-bells'],
  ['one-duck-vote', 'ducks-vote'],
  ['no-night-bread', 'bread-licence'],
  ['quiet-hours', 'brass-band'],
  ['short-grass', 'long-grass'],
  ['dogs-on-leads', 'dogs-off-leads'],
]

const DISMISSED = 'Dismissed'

const ENDINGS_BY_ID: Record<EndingId, Omit<Ending, 'id'>> = {
  'residents-empty': {
    title: 'A petition with more names than people',
    text: 'The village has 212 people. The petition has 340 names. Two of them are yours, and you can’t remember signing.',
    cause: 'Residents empty',
    hint: 'Lose the village',
    stamp: DISMISSED,
  },
  'residents-full': {
    title: 'Mayor of somewhere else',
    text: 'They think you’re wonderful, so they’ve told everyone. The next town heard. It has a chain, a car and you, from Monday.',
    cause: 'Residents full',
    hint: 'Be a bit too popular',
    stamp: 'Promoted',
  },
  'budget-empty': {
    title: 'The bench has been repossessed',
    text: 'Two men came for it at nine. They were very polite. They’ve left you the plaque and taken the chair you’re sitting on.',
    cause: 'Budget empty',
    hint: 'Spend like it’s not yours',
    stamp: 'Bankrupt',
  },
  'budget-full': {
    title: 'The county takes the surplus',
    text: 'You saved so much that the county noticed. They’ve sent a van for the money and a smaller van for you.',
    cause: 'Budget full',
    hint: 'Save too much',
    stamp: DISMISSED,
  },
  'echo-empty': {
    title: 'Abolished by accident',
    text: 'Nobody could remember what the council was for, so somebody tidied it away. The form was one page. It didn’t mention you.',
    cause: 'The Echo empty',
    hint: 'Be very dull indeed',
    stamp: 'Abolished',
  },
  'echo-full': {
    title: 'Clip of the week',
    text: 'It’s eleven seconds long and you’re in all of it. Nine million people have now seen you argue with a goose.',
    cause: 'The Echo full',
    hint: 'Make too much news',
    stamp: DISMISSED,
  },
  'ducks-leave': {
    title: 'The ducks leave',
    text: 'They went in a line, in order of height, and none of them looked back. The village still has a pond. Nobody can say why.',
    cause: 'Ducks empty',
    hint: 'Upset the wrong wings',
    stamp: DISMISSED,
  },
  'ducks-majority': {
    title: 'The ducks have a majority',
    text: 'All in favour? The wings went up before you’d finished the sentence. You keep the lanyard. They keep the lake.',
    cause: 'Ducks full',
    hint: 'Say yes to the pond',
    stamp: DISMISSED,
  },
  'full-year': {
    title: 'A full year',
    text: 'Twelve meetings, forty-eight motions and one chair. It’s the longest anyone’s lasted since 1974. Nobody clapped, but nobody left.',
    cause: 'Reached April',
    hint: 'Last until April',
    stamp: 'Survived',
  },
  'dot-relieved': {
    title: 'Dot has relieved you',
    text: 'You said no to Dot, then you did it twice more. She’s in your chair, she’s brought a cushion, and the meeting’s going very well.',
    cause: 'Said no to Dot three times',
    hint: 'She did warn you',
    stamp: 'Relieved',
  },
  'sea-now': {
    title: 'It’s a sea now',
    text: 'The maps have been changed and the tide’s been voted in. Great Dabbling is a port. A port has a harbour master, and it isn’t you.',
    cause: 'Finished the lake story',
    hint: 'Something about the lake',
    stamp: 'At sea',
  },
  'admiral': {
    title: 'Admiral of the pond',
    text: 'Three ferries make a fleet, and a fleet needs an admiral. You’ve a hat, a whistle and no further say in the drains.',
    cause: 'Launched three ferries',
    hint: 'Try the ferry',
    stamp: 'Aboard',
  },
  'kev-chair': {
    title: 'Kev for chair',
    text: 'He ran on one promise, and the promise was curry sauce. Meetings now take four minutes and everyone goes home happy.',
    cause: 'Finished Kev’s story',
    hint: 'Say yes to chips',
    stamp: 'Battered',
  },
  'blue-party': {
    title: 'The blue party wins',
    text: 'It started with one front door. Now they’ve nine seats out of nine, and your office is the colour of a swimming pool.',
    cause: 'Let the blue door spread',
    hint: 'It’s only a door',
    stamp: 'Outvoted',
  },
  'olive-better': {
    title: 'Olive is better at this',
    text: 'Her meeting started on time, finished early and fixed the drains. She’s nine. She says you can visit the council on Thursdays.',
    cause: 'Approved everything Olive asked',
    hint: 'Ask Olive',
    stamp: 'Replaced',
  },
  'mr-june': {
    title: 'Mr June',
    text: 'The calendar’s sold out in four countries. You’ve an agent, a robe and a scone with its own dressing room. The council will manage.',
    cause: 'The WI calendar went national',
    hint: 'Bring your own scone',
    stamp: 'Famous',
  },
  'no-record': {
    title: 'No record of this meeting',
    text: 'There are no minutes, so there was no meeting, so there’s no council, so there’s no chair. Mr Rook would show you, but it isn’t written down.',
    cause: 'Never restarted the minutes',
    hint: 'Mr Rook knows',
    stamp: 'Not noted',
  },
  'manor-annexed': {
    title: 'The manor has annexed the green',
    text: 'He owns the lake and he’s lit the lawn, and the bit between was only ever yours. You may walk on it between two and four.',
    cause: 'Sold the lake, then lit the manor',
    hint: 'Some people can’t be sold to twice',
    stamp: 'Annexed',
  },
  'cathedral': {
    title: 'A cathedral, somehow',
    text: 'It only needed a roof. It has nine now, and a gift shop. Great Dabbling is a city, and cities don’t have a parish council.',
    cause: 'Paid for the roof every time',
    hint: 'The Lord will provide the invoice',
    stamp: 'Amen',
  },
  'clamped': {
    title: 'Clamped',
    text: 'Four fines in one term means a clamp. Your car’s clamped, your chair’s clamped, and Nigel has never been so happy.',
    cause: 'Let Nigel fine you four times',
    hint: 'What car?',
    stamp: 'Clamped',
  },
  'honorary-duck': {
    title: 'Honorary duck',
    text: 'You finished the year and they’ve never liked a chair more. There was a small ceremony. You’re expected at the pond by six.',
    cause: 'A full year with Ducks above 80 since November',
    hint: 'Finish the year among friends',
    stamp: 'Quack',
  },
  'point-of-order': {
    title: 'Point of order',
    text: 'One by-law says you must. Another says you mustn’t. Mr Rook has waited thirty years to say it, and he said it beautifully.',
    cause: 'Two by-laws contradicted each other',
    hint: 'Read your own by-laws',
    stamp: 'Out of order',
  },
}

export const ENDINGS: Ending[] = ENDING_IDS.map(id => ({ id, ...ENDINGS_BY_ID[id] }))

export function ending(id: EndingId): Ending {
  return { id, ...ENDINGS_BY_ID[id] }
}

const KNOWN = new Set<unknown>(ENDING_IDS)

export function isEndingId(value: unknown): value is EndingId {
  return KNOWN.has(value)
}
