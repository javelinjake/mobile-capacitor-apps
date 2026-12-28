import type { Brush } from '../../paint'
import { icon } from '../../icons'
import { wordsWide, writeMiddle } from '../../kit/letters'
import { areGeraniumsOut } from '../../kit/months'
import { hangs, line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../../paint'

/** What stands about in the lane and on the green. Every one is a sprite with its feet on the bottom row. */

/** MUCH RATTLING in two lines on two posts, 44 by 46. A screw at each corner, done up this morning. */
export function paintName() {
  return picture(44, 48, (brush) => {
    shade(brush, 2, 45, 40, 3)
    for (const post of [5, 34]) {
      outlined(brush, '#2B8C7E', post, 0, 5, 47)
      box(brush, '#48BDAA', post + 1, 1, 1, 44)
      box(brush, '#FFF3DC', post, 0, 5, 2)
    }
    outlined(brush, '#33456E', 0, 6, 44, 23)
    box(brush, '#4F6FA8', 1, 7, 42, 1)
    box(brush, '#FFF3DC', 3, 9, 38, 17)
    writeMiddle(brush, 'Much', 0, 11, 44, '#1F3B5E')
    writeMiddle(brush, 'Rattling', 0, 19, 44, '#1F3B5E')
    for (const [x, y] of [[4, 10], [38, 10], [4, 23], [38, 23]] as const)
      box(brush, '#C1902E', x, y, 2, 2)
  })
}

/** A board about the noise, and what anybody means to do about it: 24 by 32. */
export function paintNotices() {
  return picture(24, 32, (brush) => {
    shade(brush, 1, 29, 22, 3)
    for (const leg of [3, 17])
      outlined(brush, '#7A4A33', leg, 6, 4, 26)
    outlined(brush, '#A2683A', 0, 2, 24, 20)
    box(brush, '#D5A877', 2, 5, 20, 15)
    outlined(brush, '#7A4A33', 0, 0, 24, 4)
    for (const [x, y, wide, tall, paper] of [[3, 6, 8, 11, CREAM], [12, 6, 8, 7, '#FFE08A'], [13, 14, 7, 5, '#D3EEF6']] as const) {
      box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 1, wide, tall)
      box(brush, paper, x, y, wide, tall)
      for (let row = y + 2; row < y + tall - 1; row += 2)
        box(brush, '#6F677B', x + 1, row, wide - 2 - row % 3, 1)
      // Four pins in everything.
      for (const pin of [x, x + wide - 1])
        box(brush, CORAL, pin, y, 1, 1)
    }
  })
}

/** The lamp post, 24 by 46. Its head hangs off `lean` to one side, held on with a scarf, until it has a collar. */
export function paintNoddingLamp(look: string) {
  const lean = look === 'up' ? 2 : look === 'down' ? 5 : 0
  return picture(24, 48, (brush) => {
    shade(brush, 5, 44, 14, 4)
    box(brush, PLUM, 10, 17, 5, 27)
    box(brush, '#33456E', 11, 17, 3, 27)
    box(brush, '#4F6FA8', 11, 17, 1, 27)
    outlined(brush, '#33456E', 7, 42, 10, 5)
    const x = 6 + lean
    const y = lean === 5 ? 5 : lean === 2 ? 3 : 1
    if (lean > 0) {
      // Somebody's scarf.
      outlined(brush, CORAL, 9, 15 + Math.floor(lean / 3), 8, 5)
      box(brush, CREAM, 11, 16 + Math.floor(lean / 3), 2, 3)
      outlined(brush, CORAL, 6, 18, 4, 9)
      box(brush, CREAM, 7, 24, 2, 1)
    }
    outlined(brush, '#33456E', x, y, 13, 5)
    outlined(brush, '#DCE8EE', x + 1 + (lean > 3 ? 1 : 0), y + 3, 11, 12)
    box(brush, '#FFFFFF', x + 3, y + 5, 3, 4)
    box(brush, '#33456E', x + 2 + (lean > 3 ? 2 : 0), y + 13, 9, 2)
    if (look === 'mended') {
      outlined(brush, '#4B6BE0', 7, 15, 11, 7)
      box(brush, '#8FA3F6', 8, 16, 9, 1)
      box(brush, '#33469C', 8, 20, 9, 1)
    }
  })
}

/** Its glass alight, as far over as the rest of it. The lamp's own x and feet. */
export function paintLampGlass(look: string) {
  const lean = look === 'up' ? 2 : look === 'down' ? 5 : 0
  const y = lean === 5 ? 5 : lean === 2 ? 3 : 1
  return picture(24, 48, (brush) => {
    box(brush, '#FFE9A8', 8 + lean + (lean > 3 ? 1 : 0), y + 4, 9, 9)
    box(brush, '#FFFFFF', 9 + lean, y + 5, 3, 4)
  })
}

/** Six bottles on a step, 26 by 14, in socks until there is no need. */
export function paintMilk(inSocks: boolean) {
  return picture(28, 14, (brush) => {
    shade(brush, 0, 12, 28, 2)
    for (let bottle = 0; bottle < 6; bottle++) {
      const x = 1 + bottle * 4 + (bottle > 2 ? 2 : 0)
      const y = bottle % 2
      box(brush, PLUM, x, y + 1, 4, 12)
      box(brush, '#FFFFFF', x + 1, y + 3, 2, 9)
      box(brush, ['#D8463C', '#C9CED8'][bottle % 2]!, x + 1, y + 1, 2, 1)
      if (inSocks) {
        const sock = [CORAL, TEAL, YELLOW, '#8FA3E8', '#F093B4', TEAL][bottle]!
        box(brush, sock, x + 1, y + 6, 2, 6)
        box(brush, CREAM, x + 1, y + 6, 2, 1)
      }
    }
  })
}

/** Geraniums, each with a bow: 24 by 14, to hang under a window. All winter there are only the sticks, and the bows. */
export function paintWindowBox() {
  const isOut = areGeraniumsOut()
  return picture(24, 14, (brush) => {
    for (let plant = 0; plant < 5; plant++) {
      const x = 2 + plant * 4
      if (isOut) {
        box(brush, '#2F8A57', x, 4, 4, 5)
        box(brush, '#48B06E', x + 1, 5, 1, 3)
        box(brush, plant % 2 === 0 ? CORAL : '#F093B4', x, 1 + plant % 2, 4, 3)
        box(brush, '#FFFFFF', x + 1, 1 + plant % 2, 1, 1)
      }
      else {
        box(brush, '#7A5A43', x + 1, 3 + plant % 2, 1, 6)
      }
      box(brush, YELLOW, x, 6, 1, 1)
      box(brush, YELLOW, x + 2, 6, 1, 1)
    }
    outlined(brush, '#8A5A3C', 0, 8, 24, 6)
    box(brush, '#B87A52', 1, 9, 22, 1)
  })
}

const TEAPOT = [
  '.........cC.........',
  '........cCCd........',
  '.......CCCCCC.......',
  '.....ddddddddddd....',
  '.cc.CcccCCCCCCCCdd..',
  '.cCCCccCCCCCCCCCC.d.',
  '..CCCCCWWWWWWWCCC..d',
  '...CCCCWTWTWTWCCC..d',
  '....CCCWWWWWWWCCC.d.',
  '....CCCCCCCCCCCCdd..',
  '.....dddddddddddd...',
  '......ddddddddd.....',
]

const GLAZE: Record<string, string> = { C: CORAL, c: '#F78E7C', d: '#B23F3A', W: CREAM, T: '#7E2B30' }
/** What colour it is a pixel at a time, once it has been turned by `turned`, with its middle at the middle. */
function teapotAt(across: number, down: number, turned: number): string | undefined {
  const [cos, sin] = [Math.cos(turned), Math.sin(turned)]
  return GLAZE[TEAPOT[Math.round(down * cos - across * sin + 6)]?.[Math.round(across * cos + down * sin + 9.5)] ?? '']
}

/** The sign, 28 by 34: a teapot, hanging straight on two hooks, or by one corner and pouring. */
export function paintTeapotSign(look: string) {
  const isStraight = look === 'mended'
  const [turned, middle] = isStraight ? [0, { x: 13, y: 14 }] : [-0.95, { x: 14, y: 16 }]
  return picture(28, 34, (brush) => {
    if (isStraight) {
      for (const hook of [7, 18]) {
        box(brush, '#4B6BE0', hook, 0, 2, 5)
        box(brush, '#8FA3F6', hook, 0, 1, 3)
        box(brush, '#C9CED8', hook, 5, 1, 4)
      }
    }
    else {
      // One hook left, and one more drip.
      box(brush, '#C9CED8', 18, 0, 1, 6)
      box(brush, '#8A6B4A', 6, 0, 2, 2)
      box(brush, '#7DB2E0', 5, look === 'drip' ? 31 : 28, 2, 2)
    }
    const colourAt = (x: number, y: number) => teapotAt(x - middle.x, y - middle.y, turned)
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 28; x++) {
        const colour = colourAt(x, y) ?? ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([right, below]) => colourAt(x + right!, y + below!)) ? PLUM : undefined)
        if (colour)
          box(brush, colour, x, y, 1, 1)
      }
    }
  })
}

/** Bea's drum on three legs, 20 by 20. One is short, and there is a potato with a face on under it, until it has a foot. */
export function paintDrum(look: string) {
  const isMended = look !== 'broken'
  const drop = isMended ? 0 : 1
  return picture(20, 21, (brush) => {
    shade(brush, 1, 18, 18, 3)
    for (const leg of [3, 14]) {
      const long = !isMended && leg === 14 ? 3 : 6
      box(brush, PLUM, leg, 13, 4, long)
      box(brush, '#C9CED8', leg + 1, 13, 2, long - 1)
    }
    box(brush, PLUM, 9, 13, 3, 5)
    if (isMended) {
      outlined(brush, YELLOW, 13, 16, 7, 4)
      box(brush, '#FFE09A', 14, 17, 5, 1)
    }
    else {
      roundThing(brush, '#C99257', 12, 14, 8, 6)
      box(brush, PLUM, 14, 16, 1, 1)
      box(brush, PLUM, 17, 16, 1, 1)
      box(brush, '#8A5A3C', 15, 18, 2, 1)
    }
    outlined(brush, '#D8463C', 1, 4 + drop, 18, 11)
    for (let zig = 0; zig < 4; zig++)
      line(brush, YELLOW, 2 + zig * 4, 6 + drop, 5 + zig * 4, 12 + drop)
    box(brush, '#FFE08A', 1, 13 + drop, 18, 1)
    roundThing(brush, '#FFFDF4', 0, 0 + drop, 20, 8)
    oval(brush, '#E8DCC2', 3, 3 + drop, 14, 4)
    if (look === 'boom') {
      for (const [x, wide] of [[5, 4], [11, 4]] as const)
        box(brush, '#D8C9AC', x, 3, wide, 1)
    }
  })
}

/** Left, and Other Left: 16 by 8, in splinters or with something soft on the ends. */
export function paintDrumsticks(isMended: boolean) {
  return picture(18, 9, (brush) => {
    shade(brush, 1, 7, 16, 2)
    for (const y of [0, 5]) {
      line(brush, PLUM, y === 0 ? 3 : 0, y, 13, y, 3)
      line(brush, '#D6995E', y === 0 ? 4 : 1, y + 1, 13, y + 1)
      if (isMended) {
        roundThing(brush, YELLOW, 12, Math.max(0, y - 1), 6, 5)
        box(brush, '#FFE09A', 13, y + 1, 2, 1)
      }
      else {
        for (const [x, down] of [[14, -1], [16, 1], [15, 3]] as const)
          box(brush, '#F0C091', x, y + down, 2, 1)
      }
    }
  })
}

/** A cart with one wheel you can see, 34 by 24, and a book to stop it going anywhere. */
export function paintHandcart(hasBook: boolean) {
  return picture(38, 26, (brush) => {
    shade(brush, 1, 23, 36, 3)
    line(brush, PLUM, 28, 10, 36, 4, 3)
    line(brush, '#D6995E', 29, 10, 36, 5)
    box(brush, PLUM, 30, 13, 3, 11)
    outlined(brush, '#2B8C7E', 1, 4, 30, 11)
    box(brush, '#48BDAA', 2, 5, 28, 2)
    for (const board of [9, 16, 23])
      box(brush, '#1E7470', board, 5, 1, 9)
    // Turnips, wrapped one by one in newspaper.
    for (const [index, x] of [4, 11, 18].entries()) {
      roundThing(brush, index === 1 ? '#E2DCF0' : '#FFFDF4', x, 0 + index % 2, 9, 7)
      box(brush, '#8E8598', x + 2, 2 + index % 2, 5, 1)
      box(brush, '#8E8598', x + 3, 4 + index % 2, 3, 1)
    }
    roundThing(brush, '#8A5A3C', 8, 10, 15, 15)
    oval(brush, '#C99A5B', 10, 12, 11, 11)
    box(brush, '#8A5A3C', 15, 12, 1, 11)
    box(brush, '#8A5A3C', 10, 17, 11, 1)
    roundThing(brush, '#E9B13F', 13, 15, 5, 5)
    if (hasBook) {
      outlined(brush, '#8E5BB0', 0, 20, 11, 5)
      box(brush, CREAM, 1, 22, 9, 1)
    }
  })
}

/** Facing the wall, or facing you: 12 by 18. It depends what day it is, and how many trains. */
export function paintGnome(isFacingYou: boolean) {
  return picture(12, 19, (brush) => {
    shade(brush, 0, 17, 12, 2)
    for (let row = 0; row < 7; row++) {
      const half = Math.ceil((row + 1) * 0.72)
      box(brush, PLUM, 6 - half, row, half * 2, 1)
      if (row > 0)
        box(brush, row === 6 ? '#B23F3A' : CORAL, 7 - half, row, half * 2 - 2, 1)
    }
    outlined(brush, isFacingYou ? '#F0B898' : '#F4F1F8', 1, 6, 10, 6)
    outlined(brush, '#4F8FCB', 1, 11, 10, 7)
    box(brush, '#7DB2E0', 2, 12, 2, 4)
    if (isFacingYou) {
      box(brush, PLUM, 3, 8, 1, 1)
      box(brush, PLUM, 8, 8, 1, 1)
      box(brush, '#E0806C', 5, 8, 2, 2)
      outlined(brush, '#F4F1F8', 2, 9, 8, 6)
      box(brush, '#F4F1F8', 3, 9, 6, 1)
    }
    outlined(brush, '#4A2E22', 1, 15, 5, 3)
    outlined(brush, '#4A2E22', 6, 15, 5, 3)
  })
}

const SOCKS = [CORAL, '#8FA3E8', YELLOW, TEAL, '#F093B4', CREAM, '#8E5BB0'] as const

/** One long line of odd socks, 98 by 36, with five pegs to each, or one. Two frames of swinging. */
export function paintSocks(look: string) {
  const [pegs, frame] = look.split('/').map(Number) as [number, number]
  return picture(98, 36, (brush) => {
    for (const pole of [0, 93]) {
      shade(brush, pole - 1, 33, 7, 3)
      outlined(brush, '#8A6B4A', pole, 0, 5, 35)
      box(brush, '#A98A66', pole + 1, 1, 1, 32)
    }
    const lineAt = (x: number) => 5 + hangs((x - 3) / 91, 4)
    for (let x = 4; x < 94; x++)
      box(brush, PLUM, x, lineAt(x), 1, 1)
    SOCKS.forEach((colour, sock) => {
      const x = 9 + sock * 12
      const y = lineAt(x + 3) + 1
      const swing = (sock + frame) % 2
      outlined(brush, colour, x, y, 7, 11)
      outlined(brush, colour, x + swing, y + 8, 10, 6)
      box(brush, colour, x + 1, y + 7, 5, 5)
      box(brush, 'rgba(255, 255, 255, 0.5)', x + 1, y + 1, 5, 2)
      if (sock % 2 === 0)
        box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 5, 5, 1)
      for (let peg = 0; peg < pegs; peg++)
        box(brush, peg % 2 === 0 ? '#E3B878' : '#A2683A', pegs === 1 ? x + 3 : x + 1 + peg, y - 3, 1, 5)
    })
  })
}

/** How many things there is room for on the table: two rows of three. */
export const ON_THE_TABLE = 6

/** Yours, on Wednesdays, 56 by 42: a trestle with a cloth on it. The rest of the week it has its card out, and a stone to keep it there. */
export function paintLaneTable(isOpen: boolean, goods: readonly string[]) {
  return picture(56, 42, (brush) => {
    shade(brush, 2, 38, 52, 4)
    for (const leg of [7, 45]) {
      for (const side of [-4, 4]) {
        line(brush, PLUM, leg, 22, leg + side, 38, 3)
        line(brush, '#C99A5B', leg + 1, 22, leg + side + 1, 38)
      }
    }
    outlined(brush, '#C99A5B', 0, 14, 56, 11)
    box(brush, '#E3B878', 1, 15, 54, 6)
    if (!isOpen) {
      outlined(brush, '#8FD6CC', 34, 9, 18, 9)
      box(brush, '#C4EDE6', 35, 10, 16, 3)
      roundThing(brush, '#A9A0B0', 38, 4, 10, 7)
      box(brush, '#CAC1CC', 40, 5, 4, 2)
      const wide = wordsWide('Wednesdays') + 6
      outlined(brush, CREAM, 2, 24, wide, 9)
      writeMiddle(brush, 'Wednesdays', 2, 26, wide, '#B23F3A')
      return
    }
    outlined(brush, '#8FD6CC', 0, 13, 56, 18)
    box(brush, '#C4EDE6', 1, 14, 54, 9)
    box(brush, '#5DB3A7', 1, 23, 54, 1)
    for (let stripe = 3; stripe < 52; stripe += 8)
      box(brush, '#FFFFFF', stripe, 24, 4, 6)
    goods.slice(0, ON_THE_TABLE).forEach((id, index) => brush.drawImage(icon(id), 5 + index % 3 * 17 + (index > 2 ? 4 : 0), index > 2 ? 9 : 1))
    if (goods.length === 0) {
      // Nothing left, so she has put a rock cake out, for company.
      roundThing(brush, CREAM, 18, 14, 20, 8)
      roundThing(brush, '#A2683A', 22, 8, 12, 10)
      box(brush, '#C98B56', 24, 9, 5, 3)
      box(brush, PLUM, 30, 12, 1, 1)
      box(brush, PLUM, 26, 14, 1, 1)
    }
  })
}

/** The duck, 14 by 11, two frames of paddling. */
export function paintDuck(look: string) {
  return picture(15, 12, (brush) => {
    roundThing(brush, '#A97B4F', 0, 4, 12, 7)
    box(brush, '#C99A6B', 2, 5, 6, 2)
    outlined(brush, '#2B8C7E', 8, 0, 6, 7)
    box(brush, '#FFFFFF', 8, 6, 5, 1)
    box(brush, PLUM, 11, 2, 1, 1)
    box(brush, YELLOW, 13, 3, 2, 2)
    box(brush, '#D8F3F8', look === '0' ? 0 : 1, 11, 11, 1)
  })
}

/** Rings on the pond, from the outside in: 100 by 52, three frames. */
export function paintRings(frame: string) {
  const inset = 6 + Number(frame) * 10
  return picture(100, 52, (brush) => {
    for (const step of [0, 14]) {
      const [x, y] = [inset + step, Math.round((inset + step) * 0.5)]
      const [wide, tall] = [100 - x * 2, 52 - y * 2]
      if (wide < 14 || tall < 8)
        continue
      for (let row = 0; row < tall; row++) {
        const lean = (row + 0.5 - tall / 2) / (tall / 2)
        const half = Math.round(wide / 2 * Math.sqrt(1 - lean * lean))
        box(brush, '#D8F3F8', 50 - half, y + row, 2, 1)
        box(brush, '#D8F3F8', 48 + half, y + row, 2, 1)
      }
    }
  })
}

/** A pair of hands for the clock tower, 34 across. `turn` is how far round, from 0 to 1. */
export function paintTowerHand(size: number, turn: number, isHour: boolean) {
  return picture(size, size, (brush) => {
    const middle = Math.floor(size / 2) - 1
    const angle = turn * Math.PI * 2
    const reach = isHour ? 7 : 11
    line(brush, isHour ? PLUM : '#B23F3A', middle, middle, middle + Math.round(Math.sin(angle) * reach), middle - Math.round(Math.cos(angle) * reach), 2)
    if (!isHour) {
      box(brush, PLUM, middle - 1, middle - 1, 4, 4)
      box(brush, YELLOW, middle, middle, 2, 2)
    }
  })
}

/** The front of your table when it is yours to stand behind: mint and white, and a border along the bottom that Hilda did herself. */
export function paintTableCloth(brush: Brush, wide: number, tall: number) {
  const top = tall - 26
  box(brush, PLUM, 0, top - 1, wide, 21)
  box(brush, '#8FD6CC', 1, top, wide - 2, 19)
  for (let stripe = 5; stripe < wide - 6; stripe += 12)
    box(brush, '#FFFFFF', stripe, top, 6, 16)
  box(brush, '#C4EDE6', 1, top, wide - 2, 1)
  for (let stitch = 3; stitch < wide - 3; stitch += 4)
    box(brush, '#E8604E', stitch, top + 17, 2, 1)
}
