import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, TEAL, YELLOW } from '../paint'
import { PLASTICS, tones } from './colours'
import { books, mug } from './cupboards'
import { line, oval, roundThing } from './shapes'

/** Shelves of any width full of small things, and racks and boards of tools. No two places on a shelf match. */

export type Goods = 'tins' | 'jars' | 'bottles' | 'boxes' | 'books' | 'cups' | 'spools' | 'parcels' | 'prizes' | 'mixed'

type Single = Exclude<Goods, 'mixed' | 'books'>
const MIXED: Single[] = ['tins', 'jars', 'boxes', 'bottles', 'tins', 'boxes']
const BRIGHT = [CORAL, TEAL, YELLOW, '#8FA3E8', CREAM, '#48B06E', '#F093B4']
const bright = (roll: number) => BRIGHT[Math.floor(roll * BRIGHT.length)]!

/** Each paints one thing and says how wide it came out. */
const THINGS: Record<Single, (brush: Brush, x: number, base: number, roll: number, room: number) => number> = {
  tins: (brush, x, base, roll) => {
    const tall = roll > 0.7 ? 6 : 8
    outlined(brush, bright(roll), x, base - tall, 7, tall)
    box(brush, '#C9CED8', x + 1, base - tall + 1, 5, 1)
    box(brush, CREAM, x + 1, base - tall + 3, 5, 2)
    // Two high, now and then.
    if (roll > 0.7) {
      outlined(brush, bright(1 - roll), x, base - 11, 7, 6)
      box(brush, '#C9CED8', x + 1, base - 10, 5, 1)
      box(brush, CREAM, x + 1, base - 8, 5, 1)
    }
    return 7
  },
  jars: (brush, x, base, roll) => {
    outlined(brush, '#D3EEF6', x, base - 9, 7, 9)
    box(brush, bright(roll), x + 1, base - 6, 5, 5)
    box(brush, 'rgba(255, 255, 255, 0.6)', x + 1, base - 7, 1, 5)
    outlined(brush, roll > 0.5 ? CORAL : '#E9B13F', x, base - 11, 7, 3)
    return 7
  },
  bottles: (brush, x, base, roll) => {
    const glass = ['#48B06E', '#8A5A3C', '#6FA9C9'][Math.floor(roll * 3)]!
    outlined(brush, glass, x, base - 8, 5, 8)
    box(brush, PLUM, x + 1, base - 11, 3, 4)
    box(brush, glass, x + 2, base - 10, 1, 3)
    box(brush, CREAM, x + 1, base - 5, 3, 2)
    return 5
  },
  boxes: (brush, x, base, roll, room) => {
    const wide = Math.min(room, 7 + Math.floor(roll * 5))
    const tall = 7 + Math.floor(roll * 23) % 5
    outlined(brush, roll > 0.6 ? bright(roll) : '#E2B07A', x, base - tall, wide, tall)
    box(brush, 'rgba(255, 255, 255, 0.45)', x + 1, base - tall + 1, wide - 2, 1)
    box(brush, roll > 0.6 ? CREAM : '#B9834C', x + 2, base - 4, wide - 4, 2)
    return wide
  },
  cups: (brush, x, base, roll) => {
    mug(brush, bright(roll), x, base - 7)
    return 7
  },
  spools: (brush, x, base, roll) => {
    const [light, main] = Object.values(PLASTICS)[Math.floor(roll * 5)]!
    outlined(brush, main, x, base - 10, 8, 10)
    box(brush, light, x + 2, base - 9, 4, 8)
    box(brush, PLUM, x + 3, base - 6, 2, 3)
    return 7
  },
  parcels: (brush, x, base, roll, room) => {
    const wide = Math.min(room, 8 + Math.floor(roll * 7))
    const tall = 6 + Math.floor(roll * 29) % 6
    outlined(brush, roll > 0.5 ? '#E2B07A' : '#D2A46C', x, base - tall, wide, tall)
    box(brush, '#F0C998', x + 1, base - tall + 1, wide - 2, 1)
    box(brush, roll > 0.35 ? CORAL : CREAM, x + Math.floor(wide / 2), base - tall + 1, 1, tall - 2)
    box(brush, CREAM, x + 2, base - 4, 3, 2)
    return wide
  },
  prizes: (brush, x, base, roll) => {
    // Bears, mostly.
    const fur = ['#C98B56', '#F6A8C6', '#8FA3E8', '#FFE08A'][Math.floor(roll * 4)]!
    outlined(brush, fur, x, base - 11, 3, 3)
    outlined(brush, fur, x + 6, base - 11, 3, 3)
    outlined(brush, fur, x, base - 5, 9, 5)
    outlined(brush, fur, x + 1, base - 10, 7, 6)
    box(brush, PLUM, x + 3, base - 8, 1, 1)
    box(brush, PLUM, x + 5, base - 8, 1, 1)
    box(brush, CREAM, x + 3, base - 4, 3, 2)
    return 9
  },
}

/** A row of things standing on a line, 11 tall at most. `base` is the row under their feet. */
export function goods(brush: Brush, kind: Goods, x: number, base: number, wide: number, salt = 0) {
  if (kind === 'books') {
    books(brush, x, base - 11, wide, 11, salt)
    return
  }
  let across = 0
  for (let place = 0; across + 5 < wide; place++) {
    // Spools take turns, so all five plastics show.
    const roll = kind === 'spools' ? (place * 2 + salt) % 5 / 5 : scatter(place, salt, 141)
    const single: Single = kind === 'mixed' ? MIXED[Math.floor(roll * MIXED.length)]! : kind
    const width = THINGS[single](brush, x + across, base, kind === 'mixed' ? scatter(place, salt, 142) : roll, wide - across)
    // Something has sold.
    across += width + (scatter(place, salt, 143) > 0.86 ? 6 : 1)
  }
}

/** One shelf on the wall with things on it, `wide` by 16: 11 of things and 5 of shelf. Painted on. */
export function shelf(brush: Brush, x: number, y: number, wide: number, kind: Goods = 'mixed', { tone = 'honey', salt = 0 }: { tone?: Tone, salt?: number } = {}) {
  const wood = tones(tone)
  shade(brush, x + 1, y + 16, wide - 2, 2, 0.2)
  goods(brush, kind, x + 2, y + 12, wide - 4, salt)
  outlined(brush, wood.shade, x, y + 11, wide, 5)
  box(brush, wood.main, x + 1, y + 12, wide - 2, 1)
}

/** Shelves that stand on the floor, `wide` by 8 and 16 more for each row. `kinds` says what is on each row, from the top. A sprite. */
export function paintShelves({ wide = 48, kinds = ['tins', 'jars', 'boxes'], tone = 'honey', salt = 0 }: { wide?: number, kinds?: readonly Goods[], tone?: Tone, salt?: number } = {}) {
  const tall = kinds.length * 16 + 8
  return picture(wide, tall, (brush) => {
    const wood = tones(tone)
    shade(brush, 1, tall - 4, wide - 2, 4)
    outlined(brush, wood.main, 0, 0, wide, tall - 2)
    box(brush, wood.light, 1, 1, wide - 2, 1)
    kinds.forEach((kind, row) => {
      const top = 3 + row * 16
      box(brush, wood.dark, 3, top, wide - 6, 13)
      shade(brush, 3, top, wide - 6, 2, 0.35)
      goods(brush, kind, 4, top + 13, wide - 8, salt + row * 7)
      box(brush, wood.light, 1, top + 13, wide - 2, 1)
      box(brush, wood.shade, 1, top + 15, wide - 2, 1)
    })
  })
}

/** Pigeonholes for the post, each 12 by 9, with letters in most of them. `across` holes wide and `down` high, 2 more all round. Painted on. */
export function pigeonholes(brush: Brush, x: number, y: number, { across = 6, down = 4, tone = 'chestnut', salt = 0 }: { across?: number, down?: number, tone?: Tone, salt?: number } = {}) {
  const wood = tones(tone)
  const wide = across * 12 + 3
  const tall = down * 9 + 3
  shade(brush, x + 1, y + tall, wide - 2, 2, 0.2)
  outlined(brush, wood.main, x, y, wide, tall)
  box(brush, wood.light, x + 1, y + 1, wide - 2, 1)
  const papers = [CREAM, '#FFFFFF', '#F7D9A8', '#D3EEF6', '#FBC9DB']
  for (let row = 0; row < down; row++) {
    for (let hole = 0; hole < across; hole++) {
      const left = x + 2 + hole * 12
      const top = y + 2 + row * 9
      box(brush, wood.dark, left, top, 11, 8)
      shade(brush, left, top, 11, 2, 0.4)
      const letters = Math.floor(scatter(hole, row, salt + 151) * 5)
      for (let letter = 0; letter < letters; letter++) {
        const paper = papers[Math.floor(scatter(hole * 9 + letter, row, salt + 152) * papers.length)]!
        const short = letter % 2
        box(brush, paper, left + 1 + letter * 2, top + 2 + short, 2, 6 - short)
        box(brush, 'rgba(32, 18, 58, 0.25)', left + 2 + letter * 2, top + 2 + short, 1, 6 - short)
      }
    }
  }
}

/** A letter or parcel rack with a name on each: this is one label, 9 by 3, to put under a hole or a drawer. */
export function label(brush: Brush, x: number, y: number) {
  box(brush, CREAM, x, y, 9, 3)
  box(brush, '#8A5A3C', x + 2, y + 1, 5, 1)
}

const ROPES = [['#F0D09A', '#D9B376', '#A87B48'], ['#7DB2E0', '#4F8FCB', '#33669B'], ['#FFA765', '#E8641C', '#A8400E'], ['#FFFDF4', '#E9DFC8', '#B9A98F'], ['#7FD48E', '#48B06E', '#2F8A57']] as const

/** Coils of rope on pegs, 15 for each and 22 tall. For the chandlery. Painted on. */
export function ropeRack(brush: Brush, x: number, y: number, wide = 62) {
  outlined(brush, tones('honey').shade, x, y, wide, 4)
  for (let coil = 0; coil * 15 + 15 < wide; coil++) {
    const [light, main, dark] = ROPES[coil % ROPES.length]!
    const left = x + 2 + coil * 15
    roundThing(brush, main, left, y + 5, 13, 17)
    oval(brush, light, left + 2, y + 6, 7, 12)
    oval(brush, main, left + 3, y + 7, 7, 13)
    oval(brush, PLUM, left + 4, y + 9, 5, 9)
    for (let turn = 8; turn < 20; turn += 2) {
      box(brush, dark, left + 1, y + turn, 2, 1)
      box(brush, dark, left + 10, y + turn, 2, 1)
    }
    // Where it is tied, and the peg it hangs from.
    box(brush, light, left + 5, y + 5, 3, 5)
    box(brush, dark, left + 5, y + 10, 3, 1)
    box(brush, '#FFE08A', left + 6, y + 2, 2, 3)
  }
}

/** Fishing rods stood in a rack with their reels on, 9 for each and 46 tall. Painted on. */
export function rodRack(brush: Brush, x: number, y: number, wide = 48) {
  for (let rod = 0; rod * 9 + 9 < wide; rod++) {
    const left = x + 5 + rod * 9
    const colour = ['#8A5A3C', '#33456E', '#B23F3A', '#2F8A57'][rod % 4]!
    const top = y + 2 + (rod * 5) % 6
    box(brush, PLUM, left - 1, top, 3, y + 42 - top)
    box(brush, colour, left, top + 1, 1, y + 41 - top)
    box(brush, '#E9D9B4', left - 1, y + 31, 3, 10)
    for (let ring = top + 4; ring < y + 24; ring += 7)
      box(brush, '#C9CED8', left + 1, ring, 2, 1)
    roundThing(brush, '#C9CED8', left - 3, y + 24, 7, 7)
    box(brush, PLUM, left, y + 27, 1, 1)
    box(brush, CORAL, left + 4, y + 26, 2, 2)
  }
  for (const rail of [14, 40]) {
    outlined(brush, tones('honey').shade, x, y + rail, wide, 5)
    box(brush, tones('honey').main, x + 1, y + rail + 1, wide - 2, 1)
  }
}

/** Dov's reel of nylon on its stand, 32 by 34. Without the handle nobody can wind any off. A sprite. */
export function paintNylonReel({ hasHandle = true }: { hasHandle?: boolean } = {}) {
  return picture(32, 34, (brush) => {
    const wood = tones('honey')
    shade(brush, 1, 30, 28, 4)
    outlined(brush, wood.dark, 3, 12, 5, 21)
    outlined(brush, wood.dark, 21, 12, 5, 21)
    outlined(brush, wood.shade, 1, 28, 27, 5)
    outlined(brush, CREAM, 6, 3, 17, 22)
    for (let turn = 5; turn < 23; turn += 3)
      box(brush, '#D8C9AC', 7, turn, 15, 1)
    box(brush, '#FFFFFF', 9, 4, 2, 20)
    for (const end of [3, 20]) {
      roundThing(brush, wood.main, end, 0, 7, 28)
      oval(brush, wood.light, end + 1, 1, 3, 24)
      box(brush, PLUM, end + 3, 12, 2, 3)
    }
    if (hasHandle) {
      box(brush, PLUM, 26, 12, 4, 3)
      box(brush, '#C9CED8', 26, 13, 3, 1)
      outlined(brush, CORAL, 28, 12, 4, 9)
    }
    else {
      box(brush, PLUM, 26, 12, 2, 3)
    }
  })
}

const TOOLS = [
  // A hammer, a spanner, a screwdriver, pliers, a saw and a brush.
  ['.KKKKKKK.', 'KccccccCK', 'KccKKKccK', '.K.KwK.K.', '...KwK...', '...KwK...', '...KwK...', '...KWK...', '...KKK...'],
  ['.KK.KK.', 'KcK.KcK', 'KccKccK', '.KcccK.', '..KcK..', '..KcK..', '..KcK..', '..KCK..', '...K...'],
  ['.KKK.', 'KrRrK', 'KrRrK', 'KrRrK', '.KKK.', '..c..', '..c..', '..C..', '..K..'],
  ['.K...K.', 'KcK.KcK', '.KcKcK.', '..KcK..', '.KtKtK.', 'KtK.KtK', 'KtK.KtK', 'KTK.KTK', '.K...K.'],
  ['.KKK.....', 'KwwwK....', 'KwKwKKKKK', 'KwKwKccCK', '.KwKcccK.', '..KKccCK.', '...KccK..', '...KcCK..', '....KK...'],
  ['.KKKKK.', 'KyyyyyK', 'KyyyyyK', 'KYYYYYK', '.KwwwK.', '..KwK..', '..KwK..', '..KwK..', '...K...'],
] as const

/** A pegboard like the ones in your room and your shop, 66 by 28 unless you say, `tools` of them hung up. Painted on. */
export function pegboard(brush: Brush, x: number, y: number, { wide = 66, tall = 28, tools = 5 }: { wide?: number, tall?: number, tools?: number } = {}) {
  outlined(brush, '#D5995D', x, y, wide, tall)
  box(brush, '#EDBB80', x + 1, y + 1, wide - 2, 2)
  for (let across = 4; across < wide - 2; across += 4) {
    for (let down = 5; down < tall - 1; down += 4)
      box(brush, '#A8713C', x + across, y + down, 1, 1)
  }
  const perRow = Math.max(1, Math.floor((wide - 6) / 12))
  for (let tool = 0; tool < tools; tool++) {
    const left = x + 4 + (tool % perRow) * 12
    const top = y + 6 + Math.floor(tool / perRow) * 12
    if (top + 9 > y + tall)
      break
    box(brush, 'rgba(32, 18, 58, 0.2)', left + 2, top + 2, 7, 8)
    box(brush, '#6E4530', left + 4, top - 2, 1, 2)
    stamp(brush, TOOLS[tool % TOOLS.length]!, { K: PLUM, c: '#C9CED8', C: '#98A1B3', w: '#B87A52', W: '#8A5A3C', r: CORAL, R: '#F78E7C', t: '#2B9C8F', T: '#1E7470', y: '#E9B13F', Y: '#C98622' }, left, top)
  }
}

/** A string of buoys, floats or bunting along a beam, `wide` across, hanging 14. Painted on. */
export function buoys(brush: Brush, x: number, y: number, wide = 60) {
  line(brush, '#A87B48', x, y, x + wide, y)
  for (let buoy = 0; buoy * 11 + 8 < wide; buoy++) {
    const left = x + 2 + buoy * 11
    const long = 3 + (buoy * 3) % 4
    box(brush, '#A87B48', left + 3, y, 1, long)
    roundThing(brush, [CORAL, '#FFE08A', CREAM, '#4F8FCB'][buoy % 4]!, left, y + long, 8, 10)
    box(brush, buoy % 4 === 2 ? CORAL : CREAM, left + 1, y + long + 4, 6, 2)
  }
}
