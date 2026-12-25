import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, YELLOW } from '../paint'
import { tones } from './colours'
import { writeMiddle } from './letters'
import { line, oval, roundThing } from './shapes'

/** What somebody stands behind to sell you things, and what is on it. Things that go on a counter have no shadow. */

/** Something standing on a counter: its picture, how far along, and how far down from the back edge its feet are (4 unless you say). */
export interface OnTop {
  what: HTMLCanvasElement
  x: number
  y?: number
}

const COUNTER = 39

/** How tall a counter comes out with these on it: 39, or more if something stands up above it. */
export const counterTall = (on: readonly OnTop[] = []) => COUNTER + Math.max(0, ...on.map(({ what, y = 4 }) => what.height - y))

/** Your shop's counter, any width by 39 and whatever stands up above it. Whoever is serving stands behind, on the tile above. */
export function paintCounter({ wide = 60, front = 'teal', worktop = 'honey', on = [] }: { wide?: number, front?: Tone, worktop?: Tone, on?: readonly OnTop[] } = {}) {
  const tall = counterTall(on)
  return picture(wide, tall, (brush) => {
    const top = tall - COUNTER
    const paint = tones(front)
    const wood = tones(worktop)
    shade(brush, 0, tall - 4, wide, 4)
    outlined(brush, paint.main, 0, top, wide, 36)
    box(brush, wood.light, 1, top + 1, wide - 2, 12)
    box(brush, 'rgba(255, 255, 255, 0.3)', 1, top + 1, wide - 2, 2)
    box(brush, paint.light, 1, top + 13, wide - 2, 2)
    for (let board = 7; board < wide - 2; board += 12)
      box(brush, paint.shade, board, top + 18, 1, 14)
    box(brush, paint.shade, 1, top + 32, wide - 2, 3)
    for (const { what, x, y = 4 } of on)
      brush.drawImage(what, x, top + y - what.height)
  })
}

/** The till from your shop, 15 by 12. */
export function paintTill({ tone = 'plum' }: { tone?: Tone } = {}) {
  const { main, light } = tones(tone)
  return picture(15, 12, (brush) => {
    stamp(brush, [
      '...KKKKKKKK....',
      '..KSSSSSSSSK...',
      '.KKSSSSSSSSKKK.',
      'KMMSSSSSSSSMMMK',
      'KMMSSSSSSSSMMMK',
      'KMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMK',
      'KMMYYYYYYMMlMMK',
      'KMMYYYYYYMMlMMK',
      'KMMMMMMMMMMMMMK',
      'KMMMMMMMMMMMMMK',
      '.KKKKKKKKKKKKK.',
    ], { K: PLUM, M: main, l: light, S: '#9FD3E6', Y: YELLOW })
    box(brush, '#D3EEF6', 3, 1, 4, 1)
  })
}

/** Scales for parcels, 20 by 18. Without feet they have slid round and lean, and nobody believes them. */
export function paintScales({ hasFeet = true, tone = 'coral' }: { hasFeet?: boolean, tone?: Tone } = {}) {
  return picture(20, 18, (brush) => {
    const paint = tones(tone)
    const steel = tones('steel')
    const lean = hasFeet ? 0 : 2
    if (hasFeet) {
      for (const foot of [3, 14])
        box(brush, PLUM, foot, 16, 3, 2)
    }
    outlined(brush, steel.main, 0, 0, 20, 4)
    box(brush, steel.light, 1, 1, 18, 1)
    box(brush, PLUM, 8, 3, 4, 3)
    outlined(brush, paint.main, 2, 5 + lean / 2, 16, 12 - lean / 2)
    box(brush, paint.light, 3, 6 + lean / 2, 14, 1)
    box(brush, paint.shade, 3, 14, 14, 2)
    roundThing(brush, CREAM, 5, 6, 10, 9)
    line(brush, CORAL, 10, 10, hasFeet ? 10 : 13, hasFeet ? 8 : 9)
    for (const [x, y] of [[7, 9], [12, 9]] as const)
      box(brush, '#8A5A3C', x, y, 1, 1)
  })
}

/** Each stands on `base`, 8 wide at most. */
const CAKES: readonly ((brush: Brush, x: number, base: number) => void)[] = [
  // A sponge with jam in it, a slice gone.
  (brush, x, base) => {
    box(brush, '#E2B07A', x, base - 5, 8, 5)
    box(brush, CORAL, x, base - 3, 8, 1)
    box(brush, '#FFFFFF', x, base - 6, 8, 1)
    box(brush, '#B9834C', x + 6, base - 5, 2, 5)
  },
  // Two buns with icing.
  (brush, x, base) => {
    for (const [bun, icing] of [[0, '#F6A8C6'], [4, '#FFE08A']] as const) {
      box(brush, '#C98622', x + bun, base - 2, 3, 2)
      box(brush, icing, x + bun, base - 4, 3, 2)
    }
  },
  // Chocolate, with a cherry.
  (brush, x, base) => {
    box(brush, '#6E4530', x, base - 5, 7, 5)
    box(brush, '#8A5A3C', x, base - 5, 7, 1)
    box(brush, '#FFF3DC', x, base - 3, 7, 1)
    box(brush, CORAL, x + 3, base - 7, 2, 2)
  },
  // A pie.
  (brush, x, base) => {
    box(brush, '#D6995E', x, base - 3, 8, 3)
    box(brush, '#F0C998', x + 1, base - 4, 6, 1)
    box(brush, '#A2683A', x, base - 1, 8, 1)
  },
]

/** Cakes under glass, any width by 25: two shelves of them. For the café. */
export function paintCakeCase({ wide = 44, tone = 'steel' }: { wide?: number, tone?: Tone } = {}) {
  return picture(wide, 25, (brush) => {
    const metal = tones(tone)
    outlined(brush, metal.main, 0, 0, wide, 25)
    box(brush, metal.light, 1, 1, wide - 2, 2)
    box(brush, '#F6E7C8', 2, 3, wide - 4, 19)
    for (const shelf of [0, 1]) {
      const base = 11 + shelf * 10
      box(brush, '#C9B78E', 2, base, wide - 4, 1)
      for (let place = 0; place * 10 + 13 < wide; place++)
        CAKES[(place + shelf * 2) % CAKES.length]!(brush, 4 + place * 10, base)
    }
    box(brush, metal.shade, 1, 22, wide - 2, 2)
    for (let glint = 0; glint < 14; glint++)
      box(brush, 'rgba(255, 255, 255, 0.4)', 18 - glint, 4 + glint, 3, 1)
  })
}

/** A tea urn, 16 by 28, for the canteen. Without its tap there is only the hole. */
export function paintUrn({ hasTap = true }: { hasTap?: boolean } = {}) {
  return picture(16, 28, (brush) => {
    const steel = tones('steel')
    outlined(brush, PLUM, 6, 0, 4, 3)
    outlined(brush, steel.shade, 1, 2, 14, 5)
    box(brush, steel.light, 3, 3, 6, 1)
    outlined(brush, steel.main, 0, 6, 16, 18)
    box(brush, steel.light, 2, 7, 3, 16)
    box(brush, steel.shade, 11, 7, 2, 16)
    box(brush, steel.dark, 13, 7, 2, 16)
    for (const band of [9, 21])
      box(brush, tones('brass').main, 1, band, 14, 1)
    // The dent anybody would know anywhere.
    box(brush, steel.shade, 5, 12, 3, 2)
    box(brush, steel.light, 5, 14, 3, 1)
    if (hasTap) {
      outlined(brush, tones('brass').main, 6, 16, 4, 6)
      outlined(brush, CORAL, 5, 14, 6, 3)
    }
    else {
      box(brush, PLUM, 7, 17, 2, 2)
    }
    outlined(brush, '#3A3458', 2, 23, 12, 5)
    box(brush, '#5BE0A0', 11, 25, 1, 1)
  })
}

/** The coffee machine at The Chipped Mug, 34 by 26. Without the knob, a pair of pliers does for the steam. */
export function paintCoffeeMachine({ tone = 'coral', hasKnob = true }: { tone?: Tone, hasKnob?: boolean } = {}) {
  return picture(34, 26, (brush) => {
    const paint = tones(tone)
    const steel = tones('steel')
    // Cups keeping warm on top.
    for (const [x, colour] of [[4, CREAM], [10, '#8FD6CC'], [16, CREAM], [22, YELLOW]] as const)
      outlined(brush, colour, x, 0, 6, 5)
    outlined(brush, paint.main, 0, 4, 34, 11)
    box(brush, paint.light, 1, 5, 32, 2)
    box(brush, paint.shade, 1, 13, 32, 1)
    roundThing(brush, CREAM, 14, 6, 7, 7)
    line(brush, CORAL, 17, 9, 18, 8)
    outlined(brush, steel.shade, 2, 14, 30, 9)
    box(brush, '#6B748A', 3, 15, 28, 3)
    for (const spout of [7, 18]) {
      outlined(brush, steel.main, spout, 14, 7, 4)
      box(brush, PLUM, spout - 3, 16, 4, 2)
      outlined(brush, CREAM, spout + 1, 18, 5, 5)
    }
    // The steam pipe, and what turns it.
    box(brush, steel.light, 29, 15, 1, 7)
    if (hasKnob) {
      roundThing(brush, '#48BDAA', 26, 7, 7, 6)
    }
    else {
      box(brush, steel.light, 28, 9, 2, 2)
      line(brush, PLUM, 29, 9, 33, 4)
      line(brush, CORAL, 30, 10, 33, 7)
    }
    outlined(brush, steel.main, 0, 22, 34, 4)
    box(brush, steel.light, 1, 23, 32, 1)
  })
}

/** The bell you ring, 8 by 6. */
export function paintBell() {
  return picture(8, 6, brush => stamp(brush, [
    '...KK...',
    '..KYYK..',
    '.KhYYyK.',
    '.KhYYyK.',
    'KKKKKKKK',
    '.KKKKKK.',
  ], { K: PLUM, Y: '#E9B13F', y: '#C1902E', h: '#FFE08A' }))
}

/** A jar with a lid, 9 by 13. `sweets` are the colours in it. */
export function paintJar({ sweets = [CORAL, YELLOW, '#48BDAA', '#F093B4'] }: { sweets?: readonly string[] } = {}) {
  return picture(9, 13, (brush) => {
    outlined(brush, '#D3EEF6', 0, 2, 9, 11)
    for (let sweet = 0; sweet < 12; sweet++)
      box(brush, sweets[(sweet * 5 + Math.floor(sweet / 3)) % sweets.length]!, 1 + (sweet % 3) * 2 + (Math.floor(sweet / 3) % 2), 10 - Math.floor(sweet / 3) * 2, 2, 2)
    box(brush, 'rgba(255, 255, 255, 0.55)', 2, 4, 1, 7)
    outlined(brush, CORAL, 1, 0, 7, 4)
  })
}

/** Paper on a counter: forms, a ledger or a newspaper, 12 by 7. */
export function paintPapers({ colour = CREAM }: { colour?: string } = {}) {
  return picture(12, 7, (brush) => {
    outlined(brush, '#D8C9AC', 0, 1, 12, 6)
    box(brush, colour, 1, 1, 10, 4)
    for (const [y, wide] of [[2, 7], [4, 5]] as const)
      box(brush, '#A89880', 2, y, wide, 1)
    box(brush, '#4B6BE0', 9, 0, 1, 4)
  })
}

const BOOTH = { wide: 40, tall: 50 }

/** What is inside a booth: warm light on the back of it. Paint it on to the wall, at the same place as the booth. */
export function boothInside(brush: Brush, x: number, y: number) {
  box(brush, '#D99A3C', x + 4, y + 14, 32, 24)
  box(brush, '#FFBE5B', x + 7, y + 17, 27, 18)
  shade(brush, x + 7, y + 17, 27, 3, 0.15)
}

/** The ticket office at the station, or Mr Cole's change: 40 by 50, with a window you can see through. Whoever is in it stands just behind. */
export function paintBooth({ words = 'Tickets', tone = 'cream' }: { words?: string, tone?: Tone } = {}) {
  return picture(BOOTH.wide, BOOTH.tall, (brush) => {
    const paint = tones(tone)
    shade(brush, 0, 46, 40, 4)
    outlined(brush, paint.main, 0, 0, 40, 49)
    box(brush, paint.light, 1, 1, 38, 1)
    box(brush, '#263557', 3, 3, 34, 9)
    writeMiddle(brush, words, 3, 5, 34, '#FFF3DC')
    box(brush, PLUM, 5, 15, 30, 22)
    brush.clearRect(6, 16, 28, 21)
    // The counter, and the front under it.
    outlined(brush, '#A2683A', 1, 34, 38, 6)
    box(brush, '#C98B56', 2, 35, 36, 1)
    box(brush, '#E9CFA0', 1, 39, 38, 9)
    box(brush, paint.shade, 1, 46, 38, 2)
    for (const board of [10, 20, 30])
      box(brush, paint.shade, board, 40, 1, 7)
    oval(brush, PLUM, 16, 36, 8, 2)
  })
}
