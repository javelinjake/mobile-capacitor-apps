export interface Rumour {
  /** What people think it's for: "It's cheese." */
  claim: string
  /** The same, in the middle of a list: "a bus, cheese, free". */
  short: string
  headline: string
  story: string
}

/** The Evening Wait, one for each place after the door. */
export const RUMOURS = {
  'bus': {
    claim: 'It’s a bus',
    short: 'a bus',
    headline: 'IT’S A BUS',
    story: '“It’ll be along in a minute,” said a woman with a timetable. It was last year’s timetable.',
  },
  'cheese': {
    claim: 'It’s cheese',
    short: 'cheese',
    headline: 'IT’S CHEESE, SAYS MAN',
    story: '“You can smell it from the bypass,” said a man who has been here since Tuesday. The door remains shut.',
  },
  'free': {
    claim: 'It’s free',
    short: 'free',
    headline: 'WHATEVER IT IS, IT’S FREE',
    story: 'Nobody has been charged so far, which experts called “a good sign”. The tea is still £2.',
  },
  'closing': {
    claim: 'It’s closing',
    short: 'closing',
    headline: 'LAST CHANCE, PROBABLY',
    story: 'The door will close soon, according to someone further back. It has not yet opened.',
  },
  'somewhere-else': {
    claim: 'It’s a door to somewhere else',
    short: 'a door to somewhere else',
    headline: 'DOOR “LEADS SOMEWHERE”',
    story: 'A scientist has confirmed there is another side to it. She has joined at Calais.',
  },
} as const satisfies Record<string, Rumour>

export type RumourId = keyof typeof RUMOURS
