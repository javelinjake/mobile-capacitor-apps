import type { Brush } from '../paint'
import type { Tone } from './colours'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { tones } from './colours'
import { writeMiddle } from './letters'
import { line, oval, roundThing } from './shapes'

/** The arcade on the pier. Sprites, with their shadows, feet on the bottom row. Every `...Lit` goes in `paintLit`. */

export type Game = 'fish' | 'gulls' | 'tram' | 'stars'

/** Games nobody else has: catching fish, minding your chips, driving Len's tram, and stars into a net. */
const GAMES: Record<Game, (brush: Brush, x: number, y: number, frame: number) => void> = {
  fish: (brush, x, y, frame) => {
    box(brush, '#BFE6F7', x, y, 16, 3)
    box(brush, '#2E7FA8', x, y + 3, 16, 11)
    box(brush, CORAL, x + 5, y + 1, 6, 2)
    box(brush, '#FFFFFF', x + 8, y + 3, 1, 5 + frame * 2)
    for (const [left, top, colour] of [[1 + frame, 6, YELLOW], [10 - frame, 9, '#F093B4'], [3 - frame, 11, '#5BE0A0']] as const) {
      box(brush, colour, x + left, y + top, 4, 2)
      box(brush, colour, x + left + (colour === YELLOW ? -1 : 4), y + top - 1, 1, 1)
      box(brush, colour, x + left + (colour === YELLOW ? -1 : 4), y + top + 2, 1, 1)
    }
  },
  gulls: (brush, x, y, frame) => {
    box(brush, '#48BDE0', x, y, 16, 10)
    box(brush, '#E9CFA0', x, y + 10, 16, 4)
    for (const [left, top] of [[1, 2], [9, 4]] as const) {
      box(brush, '#FFFFFF', x + left + 2, y + top + 1, 2, 1)
      box(brush, '#FFFFFF', x + left, y + top + frame * 2, 2, 1)
      box(brush, '#FFFFFF', x + left + 4, y + top + frame * 2, 2, 1)
    }
    box(brush, YELLOW, x + 6, y + 8, 4, 3)
    box(brush, CORAL, x + 5, y + 10, 6, 3)
  },
  tram: (brush, x, y, frame) => {
    box(brush, '#FFC27A', x, y, 16, 5)
    box(brush, '#48B06E', x, y + 5, 16, 9)
    for (let row = 0; row < 9; row++) {
      const half = Math.floor(row * 0.6)
      if ((row + frame) % 2 === 0)
        box(brush, '#8A5A3C', x + 7 - half, y + 5 + row, 2 + half * 2, 1)
      box(brush, '#D3EEF6', x + 7 - half, y + 5 + row, 1, 1)
      box(brush, '#D3EEF6', x + 8 + half, y + 5 + row, 1, 1)
    }
    box(brush, '#FFF3DC', x + 2, y + 3 + frame, 2, 4)
    box(brush, CORAL, x + 12, y + 4 + frame, 2, 3)
  },
  stars: (brush, x, y, frame) => {
    for (const [left, top, colour] of [[2, 1, YELLOW], [11, 3, '#FFFFFF'], [6, 5, '#F093B4'], [13, 7, YELLOW]] as const) {
      box(brush, colour, x + left, y + top + frame * 2, 1, 3)
      box(brush, colour, x + left - 1, y + top + 1 + frame * 2, 3, 1)
    }
    box(brush, '#8A5A3C', x + 5 + frame * 3, y + 11, 6, 1)
    box(brush, '#5BE0A0', x + 6 + frame * 3, y + 12, 4, 2)
  },
}

const CABINET = { wide: 26, tall: 50 }

/** A game in a cabinet, 26 by 50. Two frames of play. Off, or out of order, its screen is dark. */
export function paintGame({ tone = 'coral', shows = 'fish', frame = 0, isOn = true }: { tone?: Tone, shows?: Game, frame?: number, isOn?: boolean } = {}) {
  return picture(CABINET.wide, CABINET.tall, (brush) => {
    const { light, main, shade: dark } = tones(tone)
    shade(brush, 0, 46, 26, 4)
    outlined(brush, main, 1, 0, 24, 48)
    // The sides stand out a little beyond the screen.
    box(brush, light, 2, 1, 2, 46)
    box(brush, dark, 22, 1, 2, 46)
    outlined(brush, isOn ? '#FFE08A' : '#8B83B0', 3, 2, 20, 8)
    for (let letter = 0; letter < 4; letter++)
      box(brush, isOn ? main : PLUM, 6 + letter * 4, 4, 3, 4)
    box(brush, PLUM, 4, 10, 18, 16)
    screen(brush, 5, 11, shows, frame, isOn)
    // The panel you lean on, with a stick and two buttons.
    outlined(brush, '#4A4170', 0, 25, 26, 8)
    box(brush, '#6A6096', 1, 26, 24, 1)
    box(brush, '#C9CED8', 6, 25, 1, 4)
    box(brush, CORAL, 5, 23, 3, 3)
    box(brush, YELLOW, 14, 28, 3, 2)
    box(brush, '#48BDAA', 19, 28, 3, 2)
    // A stripe, and the door the coins drop behind.
    box(brush, light, 4, 35, 18, 1)
    outlined(brush, dark, 8, 37, 10, 8)
    box(brush, PLUM, 10, 39, 1, 3)
    box(brush, PLUM, 14, 39, 1, 3)
    box(brush, '#FFE08A', 15, 42, 1, 1)
  })
}

/** Only the screen and the sign, for the night: the same place as the cabinet's picture. */
export function gameLit(brush: Brush, x: number, y: number, { shows = 'fish', frame = 0 }: { shows?: Game, frame?: number } = {}) {
  box(brush, '#FFE9A8', x + 4, y + 3, 18, 1)
  screen(brush, x + 5, y + 11, shows, frame, true)
}

/** 16 by 14. */
function screen(brush: Brush, x: number, y: number, game: Game, frame: number, isOn: boolean) {
  box(brush, isOn ? '#141B4A' : '#2C2648', x, y, 16, 14)
  if (!isOn) {
    for (let glint = 0; glint < 5; glint++)
      box(brush, '#4A4170', x + 8 - glint, y + 2 + glint, 2, 1)
    return
  }
  GAMES[game](brush, x, y, frame % 2)
}

/** The coin pusher, 48 by 52: glass over two shelves of coins, the top one sliding in and out in two frames. Broken, it is stuck and dark. */
export function paintCoinPusher({ tone = 'teal', frame = 0, isMended = true }: { tone?: Tone, frame?: number, isMended?: boolean } = {}) {
  return picture(48, 52, (brush) => {
    const { light, main, shade: dark } = tones(tone)
    const out = isMended ? (frame % 2) * 3 : 1
    shade(brush, 0, 48, 48, 4)
    outlined(brush, main, 0, 0, 48, 50)
    box(brush, light, 1, 1, 46, 1)
    box(brush, '#263557', 3, 3, 42, 9)
    writeMiddle(brush, 'Pennies', 3, 5, 42, isMended ? '#FFE08A' : '#8B83B0')
    // Behind the glass.
    box(brush, PLUM, 3, 13, 42, 24)
    box(brush, isMended ? '#3E3A86' : '#2C2648', 4, 14, 40, 22)
    box(brush, '#C9CED8', 4, 17, 40, 3 + out)
    box(brush, '#98A1B3', 4, 20 + out, 40, 2)
    coins(brush, 5, 15 + out, 38, 1)
    box(brush, '#C9CED8', 4, 26, 40, 6)
    box(brush, '#98A1B3', 4, 32, 40, 1)
    coins(brush, 5, 24, 38, 2)
    coins(brush, 6, 28, 36, 3)
    for (let glint = 0; glint < 16; glint++)
      box(brush, 'rgba(255, 255, 255, 0.22)', 30 - glint, 14 + glint, 4, 1)
    // The slots, and the tray your winnings land in.
    box(brush, dark, 1, 38, 46, 1)
    for (const slot of [7, 37]) {
      outlined(brush, '#C9CED8', slot, 38, 5, 6)
      box(brush, PLUM, slot + 2, 39, 1, 4)
    }
    outlined(brush, '#3A3458', 15, 40, 18, 7)
    if (isMended)
      coins(brush, 18, 43, 11, 4)
  })
}

/** Only its sign, for the night: the same place as its picture. */
export function coinPusherLit(brush: Brush, x: number, y: number) {
  writeMiddle(brush, 'Pennies', x + 3, y + 5, 42, '#FFE9A8')
}

function coins(brush: Brush, x: number, y: number, wide: number, salt: number) {
  for (let across = 0; across < wide - 2; across += 3) {
    const high = Math.floor(scatter(across, salt, 161) * 3)
    box(brush, '#B97A1E', x + across, y + 1 - high, 4, 3)
    box(brush, scatter(across, salt, 162) > 0.7 ? '#FFE9A8' : '#F2B53A', x + across, y - high, 3, 2)
  }
}

/** What the claw is up to. Without its third finger all it can do is point. */
export type Claw = 'pointing' | 'thinking' | 'closing' | 'open'
/** How far down it has come, by what it is doing. */
const DOWN: Record<Claw, number> = { pointing: 0, open: 0, thinking: 0, closing: 7 }

/** The claw machine, 34 by 62. Mended, it goes down for the bear, and comes up with him to think about it. */
export function paintClaw(claw: Claw) {
  return picture(34, 62, (brush) => {
    const { light, main, shade: dark } = tones('pink')
    shade(brush, 0, 58, 34, 4)
    outlined(brush, main, 0, 0, 34, 60)
    box(brush, light, 1, 1, 32, 1)
    outlined(brush, '#FFE08A', 3, 2, 28, 7)
    for (let star = 6; star < 28; star += 5)
      box(brush, CORAL, star, 4, 2, 2)
    box(brush, PLUM, 3, 10, 28, 32)
    box(brush, '#BFE6F7', 4, 11, 26, 30)
    box(brush, '#6B748A', 4, 11, 26, 2)
    // Everybody else in the heap, and then the bear, who is only on it when nobody has got him.
    for (const [x, y, colour] of [[4, 31, '#F093B4'], [22, 31, '#48BDAA'], [13, 34, '#8FA3E8'], [6, 35, YELLOW], [20, 35, '#F78E7C']] as const) {
      roundThing(brush, colour, x, y, 8, 8)
      box(brush, PLUM, x + 2, y + 3, 1, 1)
      box(brush, PLUM, x + 5, y + 3, 1, 1)
    }
    const down = DOWN[claw]
    bear(brush, 12, claw === 'thinking' ? 22 : 28)
    fingers(brush, 17, 18 + down, claw)
    box(brush, PLUM, 16, 13, 2, 3 + down)
    outlined(brush, '#C9CED8', 13, 15 + down, 8, 5)
    box(brush, '#EEF2F6', 14, 16 + down, 6, 1)
    for (let glint = 0; glint < 18; glint++)
      box(brush, 'rgba(255, 255, 255, 0.4)', 26 - glint, 12 + glint, 2, 1)
    outlined(brush, '#4A4170', 0, 41, 34, 7)
    box(brush, '#6A6096', 1, 42, 32, 1)
    box(brush, '#C9CED8', 8, 39, 1, 5)
    box(brush, CORAL, 7, 37, 3, 3)
    box(brush, '#5BE0A0', 15, 44, 4, 2)
    outlined(brush, PLUM, 19, 49, 12, 8)
    box(brush, '#3A3458', 20, 50, 10, 6)
    box(brush, dark, 3, 50, 12, 1)
    box(brush, '#FFE08A', 7, 52, 3, 4)
  })
}

/** He is 10 by 10, ears and all. He has stopped expecting things. */
function bear(brush: Brush, x: number, y: number) {
  for (const ear of [0, 6])
    roundThing(brush, '#C98B56', x + ear, y, 4, 4)
  roundThing(brush, '#C98B56', x, y + 1, 10, 9)
  box(brush, '#F2D9B0', x + 3, y + 6, 4, 2)
  box(brush, PLUM, x + 2, y + 4, 1, 1)
  box(brush, PLUM, x + 7, y + 4, 1, 1)
  box(brush, PLUM, x + 4, y + 6, 2, 1)
}

/** From the middle of the claw's hand: out and round whatever is under it, or only out. */
function fingers(brush: Brush, x: number, y: number, claw: Claw) {
  const isShut = claw === 'thinking' || claw === 'closing'
  for (const side of claw === 'pointing' ? [1] : [-1, 1]) {
    const [knuckle, tip] = isShut ? [x + side * 7, x + side * 5] : [x + side * 8, x + side * 9]
    finger(brush, x + side * 3, y, knuckle, y + 5)
    finger(brush, knuckle, y + 5, tip, y + (isShut ? 11 : 9))
  }
  // This one is behind the bear’s head when they are all round him.
  finger(brush, x, y, x, y + (isShut ? 2 : 8))
}

function finger(brush: Brush, fromX: number, fromY: number, toX: number, toY: number) {
  line(brush, PLUM, fromX - 1, fromY, toX - 1, toY, 3)
  line(brush, '#C9CED8', fromX, fromY + 1, toX, toY)
}

/** Its sign and the light inside, for the night: the same place as its picture. */
export function clawLit(brush: Brush, x: number, y: number) {
  box(brush, '#FFE9A8', x + 4, y + 3, 26, 1)
  box(brush, 'rgba(233, 251, 255, 0.75)', x + 4, y + 11, 26, 1)
}

/** The lucky dip: a barrel of sawdust and parcels, 26 by 30. */
export function paintLuckyDip() {
  return picture(26, 30, (brush) => {
    const wood = tones('honey')
    shade(brush, 1, 26, 24, 4)
    outlined(brush, wood.main, 1, 8, 24, 20)
    for (const stave of [6, 11, 16, 21])
      box(brush, wood.shade, stave, 9, 1, 18)
    for (const hoop of [13, 23])
      box(brush, TEAL, 2, hoop, 22, 2)
    roundThing(brush, '#E9CFA0', 0, 5, 26, 10)
    oval(brush, '#F7E3BC', 2, 6, 19, 6)
    for (const [x, y, colour] of [[4, 2, CORAL], [16, 3, '#8FA3E8'], [10, 0, YELLOW]] as const) {
      outlined(brush, colour, x, y, 7, 8)
      box(brush, CREAM, x + 3, y + 1, 1, 6)
    }
  })
}

/** Mr Cole's ghost, 26 by 40, floating a little off the floor. Two frames of drifting. Without his jaw he only looks surprised. */
export function paintGhost({ hasJaw = true, frame = 0 }: { hasJaw?: boolean, frame?: number } = {}) {
  return picture(26, 40, (brush) => {
    const up = frame % 2
    shade(brush, 5, 36, 16, 3)
    roundThing(brush, '#EDE8FA', 3, 1 - up + 1, 20, 22)
    outlined(brush, '#EDE8FA', 2, 12 - up, 22, 20)
    box(brush, '#EDE8FA', 4, 10 - up, 18, 6)
    box(brush, '#C9C1E4', 19, 8 - up, 3, 22)
    box(brush, '#FFFFFF', 5, 7 - up, 2, 18)
    // The torn hem.
    for (let tear = 3; tear < 23; tear += 7) {
      brush.clearRect(tear + up, 28 - up, 3, 4)
      box(brush, PLUM, tear + up, 28 - up, 3, 1)
    }
    for (const eye of [8, 15])
      roundThing(brush, PLUM, eye, 8 - up, 4, 6)
    if (hasJaw) {
      outlined(brush, '#FFFDF4', 7, 16 - up, 13, 7)
      box(brush, PLUM, 8, 18 - up, 11, 1)
      for (const tooth of [9, 12, 15])
        box(brush, PLUM, tooth, 17 - up, 1, 4)
    }
    else {
      box(brush, PLUM, 8, 17 - up, 11, 2)
      for (const hole of [8, 18])
        box(brush, '#98A1B3', hole, 17 - up, 1, 1)
    }
  })
}
