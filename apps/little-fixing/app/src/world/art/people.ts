import { CORAL, mirrored, picture, PLUM, stamp, TEAL, YELLOW } from './paint'

/** The player and Bex. Three drawn views, three frames each; left is right the other way round. */

export const PERSON = { width: 14, height: 26 }
export type Look = 'down' | 'up' | 'right' | 'left'
export type Step = 'stand' | 'left' | 'right' | 'blink'
export type Person = Record<Look, Record<Step, HTMLCanvasElement>>

const PLAYER_HEAD = {
  down: [
    '.....KKKK.....',
    '....KWWWWK....',
    '..KKKWWWWKKK..',
    '.KTTTwWWwTTTK.',
    '.KTHHHTTTTTTK.',
    'KTTTTTTTTTTTTK',
    'KTTTTTTTTTTTTK',
    'KDDDDDDDDDDDDK',
    'KRRSSSSSSSSRRK',
    'KRSSESSSSESSRK',
    'KRSSESSSSESSRK',
    'KRPPSSSSSSPPRK',
    '.KRSSSSSSSSRK.',
    '.KKSSSSSSSSKK.',
  ],
  up: [
    '.....KKKK.....',
    '....KWWWWK....',
    '..KKKWWWWKKK..',
    '.KTTTwWWwTTTK.',
    '.KTHHHTTTTTTK.',
    'KTTTTTTTTTTTTK',
    'KTTTTTTTTTTTTK',
    'KDDDDDDDDDDDDK',
    'KRRRRRRRRRRRRK',
    'KRRRRRRRRRRRRK',
    'KRRRRRRRRRRRRK',
    'KRRRRRRRRRRRRK',
    '.KRRRRRRRRRRK.',
    '.KKRRRRRRRRKK.',
  ],
  right: [
    '.....KKKK.....',
    '....KWWWWK....',
    '..KKKWWWWKKK..',
    '.KTTTwWWwTTTK.',
    '.KTTTTHHHTTTK.',
    'KTTTTTTTTTTTTK',
    'KTTTTTTTTTTTTK',
    'KDDDDDDDDDDDDK',
    'KRRRRRRSSSSSSK',
    'KRRRRRSSSSESSK',
    'KRRRRRSSSSESSK',
    'KRRRRRSSSPPSSK',
    '.KRRRRSSSSSSK.',
    '.KKRRSSSSSSKK.',
  ],
}

const BEX_HEAD = {
  down: [
    '.....KKKK.....',
    '....KBhBBK....',
    '....KBBBBK....',
    '..KKKBBBBKKK..',
    '.KBBBBBBBBBBK.',
    'KBBhhhBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBSSSSSSBBBBK',
    'KBSSESSSSESSBK',
    'KBSSESSSSESSBK',
    'KBPPSSSSSSPPBK',
    '.KSSSSSSSSSSK.',
    '.KKSSSSSSSSKK.',
  ],
  up: [
    '.....KKKK.....',
    '....KBhBBK....',
    '....KBBBBK....',
    '..KKKBBBBKKK..',
    '.KBBBBBBBBBBK.',
    'KBBhhhBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    '.KBBBBBBBBBBK.',
    '.KKSSSSSSSSKK.',
  ],
  right: [
    '...KKKK.......',
    '..KBhBBK......',
    '..KBBBBKK.....',
    '..KBBBBBBKKK..',
    '.KBBBBBBBBBBK.',
    'KBBBBhhhBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBBBBBSSSSSSK',
    'KBBBBBSSSSESSK',
    'KBBBBBSSSSESSK',
    'KBBBBBSSSPPSSK',
    '.KBBBSSSSSSSK.',
    '.KKBSSSSSSSKK.',
  ],
}

const BODY = {
  front: [
    '.KYYYYYYYYYYK.',
    'KYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYK',
    'KYYYYYYYYYYYYK',
    'KYKyyyyyyyyKYK',
    'KSKyyyyyyyyKSK',
  ],
  side: [
    '..KYYYYYYYYK..',
    '.KYYYYYYYYYYK.',
    '.KYYYYyYYYYYK.',
    '.KYYYYyYYYYYK.',
    '.KyyyyKyyyyyK.',
    '.KyyySSyyyyyK.',
  ],
}

const FRONT_LEGS: Record<'stand' | 'left' | 'right', string[]> = {
  stand: [
    '.KKLLLLLLLLKK.',
    '..KLLLKKLLLK..',
    '..KFFFKKFFFK..',
    '..KFFFKKFFFK..',
    '...KKK..KKK...',
  ],
  left: [
    '.KKLLLLLLLLKK.',
    '..KLLLLKFFFK..',
    '..KLLLKKKKK...',
    '..KFFFK.......',
    '..KKKKK.......',
  ],
  right: [
    '.KKLLLLLLLLKK.',
    '..KFFFKLLLLK..',
    '...KKKKKLLLK..',
    '.......KFFFK..',
    '.......KKKKK..',
  ],
}

const SIDE_LEGS: Record<'stand' | 'left' | 'right', string[]> = {
  stand: [
    '..KKLLLLLLKK..',
    '...KLLLLLLK...',
    '...KFFFFFFFK..',
    '...KFFFFFFFK..',
    '....KKKKKKK...',
  ],
  left: [
    '..KKLLLLLLKK..',
    '.KLLLLKKLLLLK.',
    '.KFFLK..KLFFFK',
    '.KFFFK..KFFFFK',
    '..KKK....KKKK.',
  ],
  right: [
    '..KKLLLLLLKK..',
    '...KLLLLLLK...',
    '..KFFKLLLK....',
    '...KKKFFFFK...',
    '.....KKKKK....',
  ],
}

/** Eyes shut: one dark line where the two pixels of eye were. */
const blink = (head: string[]) => head.map((row, index) => index === 9 ? row.replaceAll('E', 'S') : row)

function draw(head: string[], body: string[], legs: string[], isLifted: boolean, colours: Record<string, string>) {
  return picture(PERSON.width, PERSON.height, (brush) => {
    // On a walking frame the body lifts a pixel and the legs do not, so the bottom row of the body shows twice.
    if (isLifted)
      stamp(brush, [body.at(-1)!], colours, 0, 20)
    stamp(brush, [...head, ...body], colours, 0, isLifted ? 0 : 1)
    stamp(brush, legs, colours, 0, 21)
  })
}

function person(heads: Record<'down' | 'up' | 'right', string[]>, colours: Record<string, string>): Person {
  const look = (head: string[], body: string[], legs: typeof FRONT_LEGS) => ({
    stand: draw(head, body, legs.stand, false, colours),
    left: draw(head, body, legs.left, true, colours),
    right: draw(head, body, legs.right, true, colours),
    blink: draw(blink(head), body, legs.stand, false, colours),
  })
  const right = look(heads.right, BODY.side, SIDE_LEGS)
  return {
    down: look(heads.down, BODY.front, FRONT_LEGS),
    up: look(heads.up, BODY.front, FRONT_LEGS),
    right,
    left: { stand: mirrored(right.stand), left: mirrored(right.left), right: mirrored(right.right), blink: mirrored(right.blink) },
  }
}

/** One fixed look: teal bobble hat, yellow jumper. */
export const PLAYER_COLOURS: Record<string, string> = {
  K: PLUM,
  E: PLUM,
  W: '#FFF3DC',
  w: '#D8C9AC',
  T: TEAL,
  H: '#5FD0C2',
  D: '#137A78',
  R: '#6B3A2C',
  S: '#F4BC94',
  P: '#EE9A80',
  Y: YELLOW,
  y: '#C98622',
  L: '#3E4C86',
  F: '#F4EDE0',
}

/** Head and shoulders from the front, a letter to a pixel. The app's icon is drawn from this too (`brand/build.ts`). */
export const PLAYER_PORTRAIT = [...PLAYER_HEAD.down, ...BODY.front.slice(0, 4)]

export function paintPlayer(): Person {
  return person(PLAYER_HEAD, PLAYER_COLOURS)
}

export function paintBex(): Person {
  return person(BEX_HEAD, {
    K: PLUM,
    E: PLUM,
    B: '#33223A',
    h: '#6A4A63',
    S: '#8E5A3C',
    P: '#A7643F',
    Y: CORAL,
    y: '#B23F3A',
    L: '#4A3A5E',
    F: YELLOW,
  })
}
