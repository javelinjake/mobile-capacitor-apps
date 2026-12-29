/**
 * Every person in the game, as shapes. One body for everybody; only what they're carrying has a colour. The drawings,
 * the share picture and the app icon are all made from these. Feet are at 0, and the top of a head at -49.
 */
export type Colour = 'ink' | 'white' | 'queue' | 'door' | 'brolly' | 'bobble' | 'dog'

export interface Shape {
  d: string
  fill?: Colour
  stroke?: Colour
  strokeWidth?: number
}

export const LOOKS = ['plain', 'hat', 'bag', 'brolly', 'child', 'dog', 'tea', 'bobble', 'chair', 'hi-vis', 'apron'] as const
export type Look = typeof LOOKS[number]

/** Head and body, in one shape. */
export const BODY = 'M-8 -41a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM-9 -30H9Q12 -30 12 -26V-8Q12 -5 9 -5V0H-9V-5Q-12 -5 -12 -8V-26Q-12 -30 -9 -30Z'

/** A child is this much of a grown-up. */
export const CHILD_SCALE = 0.68

const CARRIED: Record<Look, Shape[]> = {
  'plain': [],
  'child': [],
  'hat': [{ d: 'M-11 -44H11V-47H7V-56H-7V-47H-11Z', fill: 'ink' }],
  'bag': [
    { d: 'M14 -14H23Q25 -14 25 -12V-2Q25 0 23 0H14Q12 0 12 -2V-12Q12 -14 14 -14Z', fill: 'door' },
    { d: 'M15 -14q3.5 -8 7 0', stroke: 'door', strokeWidth: 2.5 },
  ],
  'brolly': [
    { d: 'M-24 -52Q0 -78 24 -52Z', fill: 'brolly' },
    { d: 'M0 -60V-20', stroke: 'ink', strokeWidth: 2.5 },
  ],
  'dog': [{ d: 'M14 -9h15v6H14zM27 -14l7 2-2 6h-6zM16 -3v3M27 -3v3', fill: 'dog', stroke: 'dog', strokeWidth: 3 }],
  'tea': [
    { d: 'M8 -24H17Q19 -24 19 -22V-17Q19 -15 17 -15H8Q6 -15 6 -17V-22Q6 -24 8 -24Z', fill: 'white' },
    { d: 'M19 -22q5 3 0 6', stroke: 'white', strokeWidth: 2.5 },
  ],
  'bobble': [{ d: 'M-9 -47Q0 -56 9 -47V-42H-9ZM-3 -54a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z', fill: 'bobble' }],
  'chair': [{ d: 'M14 -20V0M-12 -16H16V-22H-12Z', stroke: 'ink', strokeWidth: 2 }],
  // Two bright bands and a strap over each shoulder.
  'hi-vis': [{ d: 'M-12 -21H12M-12 -13H12M-6 -30V-21M6 -30V-21', stroke: 'white', strokeWidth: 3 }],
  // You, and nobody else. An apron for selling tea in.
  'apron': [
    { d: 'M-5 -25H5V-19H8V-6H-8V-19H-5Z', fill: 'white' },
    { d: 'M-5 -25L-8 -30M5 -25L8 -30M-12 -18H12', stroke: 'white', strokeWidth: 2 },
  ],
}

export function carriedBy(look: Look): Shape[] {
  return CARRIED[look]
}

/** Who's in the queue, over and over: mostly nobody in particular, and every other one with something. */
const CROWD: Look[] = ['plain', 'plain', 'plain', 'dog', 'plain', 'hat', 'plain', 'tea', 'plain', 'bag', 'plain', 'bobble', 'plain', 'brolly', 'plain', 'chair', 'plain', 'child']
/** The three who were here first. */
const FIRST_THREE: Look[] = ['plain', 'bag', 'hat']

/** What the person in this place in the queue looks like, counting from the front. */
export function lookOf(index: number): Look {
  return FIRST_THREE[index] ?? CROWD[(index + 13) % CROWD.length]!
}

/** The eleven along the bottom of the ticket. */
export const ON_THE_TICKET: Look[] = ['hat', 'plain', 'tea', 'plain', 'bag', 'plain', 'bobble', 'plain', 'brolly', 'plain', 'chair']

/** Your tea table: a cloth to the ground with TEA on it, an urn and a cup. Its bottom middle is at 0. */
export const TEA_TABLE = {
  /** All the way round the outside. */
  edge: 'M-25 0V-24H-17V-45H1V-24H25V0Z',
  shapes: [
    { d: 'M-25 -24H25V0H-25Z', fill: 'brolly' },
    { d: 'M-15 -42Q-15 -44 -13 -44H-3Q-1 -44 -1 -42V-24H-15Z', fill: 'white' },
    { d: 'M-15 -39H-1M-1 -29H4V-26', stroke: 'ink', strokeWidth: 2 },
    { d: 'M9 -33H18V-26Q18 -24 16 -24H11Q9 -24 9 -26Z', fill: 'white' },
  ] satisfies Shape[],
}

/** The door: a frame, the door, its handle and its letterbox. Its bottom middle is at 0. */
export const DOOR: Shape[] = [
  { d: 'M-34 -112H34V0H-34Z', fill: 'white' },
  { d: 'M-26 -104H26V0H-26Z', fill: 'door' },
  { d: 'M12 -50a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z', fill: 'queue' },
  { d: 'M-12 -72H12V-65H-12Z', fill: 'ink' },
]
export const OPEN_DOOR: Shape[] = [DOOR[0]!, { d: DOOR[1]!.d, fill: 'ink' }]
