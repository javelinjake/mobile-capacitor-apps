import type { Brush } from '../paint'
import { SNOW } from '../kit/months'
import { hangs, line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, stamp, TEAL, YELLOW } from '../paint'

/** What December, January and February put up, build or leave behind. */

const FIR = { face: '#2C7A60', light: '#4BA583', dark: '#1D5646' }
export const BULBS = [CORAL, YELLOW, '#5FC4E8', '#F093B4', '#8FE08A']
const GLOWS = ['#FFB3A6', '#FFF3C4', '#CDEFFF', '#FFD3E2', '#D8FFD0']

/** Where the bulbs are on the big one, tier by tier. */
const ON_THE_TREE = Array.from({ length: 21 }, (_, bulb) => {
  const row = Math.floor(bulb / 3)
  const reach = 5 + row * 2.1
  return { x: Math.round(22 + (bulb % 3 - 1) * reach + (row % 2 === 0 ? 0 : 3)), y: 14 + row * 6 + (bulb % 3 === 1 ? 2 : 0) }
})

/** The village’s own, on the green, 44 by 68. The one on the high street has no star until the Longest Night, when somebody brings one. */
export function paintBigTree(hasStar = true) {
  return picture(46, 70, (brush) => {
    shade(brush, 2, 64, 42, 6, 0.3)
    outlined(brush, '#7A4A33', 19, 56, 8, 12)
    outlined(brush, CORAL, 14, 60, 18, 9)
    box(brush, '#FF9A86', 15, 61, 16, 1)
    box(brush, '#B23F3A', 15, 66, 16, 2)
    for (const [top, tall, wide] of [[41, 17, 44], [28, 18, 36], [16, 17, 26], [6, 15, 17]] as const) {
      for (let row = 0; row < tall; row++) {
        const half = Math.round(2 + (wide / 2 - 2) * row / (tall - 1))
        box(brush, PLUM, 23 - half - 1, top + row, half * 2 + 2, row === tall - 1 ? 2 : 1)
        box(brush, FIR.face, 23 - half, top + row, half * 2, 1)
        box(brush, FIR.light, 23 - half, top + row, Math.max(1, Math.round(half * 0.7)), 1)
        if (row > tall - 4)
          box(brush, FIR.dark, 23 - half + 1, top + row, half * 2 - 1, 1)
        else if (row % 3 === 1)
          box(brush, FIR.dark, 23 + Math.round(half * 0.3), top + row, Math.round(half * 0.6), 1)
      }
    }
    for (const [index, { x, y }] of ON_THE_TREE.entries()) {
      box(brush, PLUM, x - 1, y - 1, 4, 4)
      box(brush, BULBS[index % BULBS.length]!, x, y, 2, 2)
      box(brush, '#FFFFFF', x, y, 1, 1)
    }
    if (hasStar)
      star(brush, 18, 0)
  })
}

function star(brush: Brush, x: number, y: number) {
  stamp(brush, ['....KK....', '...KYYK...', '.KKKYYKKK.', 'KYYWWYYYYK', '.KYYWYYYK.', '..KYYYYK..', '..KYKKYK..', '..KK..KK..'], { K: PLUM, Y: YELLOW, W: '#FFFFFF' }, x, y)
}

/** After dark: a few less at a time, turn and turn about. 3 frames. */
export function paintBigTreeLit(frame: number, hasStar = true) {
  return picture(46, 70, (brush) => {
    for (const [index, { x, y }] of ON_THE_TREE.entries()) {
      if (index % 3 !== frame) {
        box(brush, `${GLOWS[index % GLOWS.length]!}55`, x - 1, y - 1, 4, 4)
        box(brush, GLOWS[index % GLOWS.length]!, x, y, 2, 2)
      }
    }
    if (hasStar)
      box(brush, '#FFF3C4', 21, 2, 4, 3)
  })
}

/** In a pot, by a door: 22 by 32. */
export function paintLittleTree() {
  return picture(24, 34, (brush) => {
    shade(brush, 2, 30, 20, 4)
    outlined(brush, '#C4603C', 7, 25, 10, 8)
    box(brush, '#E08055', 8, 26, 8, 1)
    for (const [top, tall, wide] of [[15, 11, 22], [8, 11, 17], [3, 9, 11]] as const) {
      for (let row = 0; row < tall; row++) {
        const half = Math.round(1 + (wide / 2 - 1) * row / (tall - 1))
        box(brush, PLUM, 12 - half - 1, top + row, half * 2 + 2, row === tall - 1 ? 2 : 1)
        box(brush, row > tall - 3 ? FIR.dark : FIR.face, 12 - half, top + row, half * 2, 1)
        box(brush, FIR.light, 12 - half, top + row, Math.ceil(half * 0.7), 1)
      }
    }
    for (const [index, [x, y]] of ([[9, 9], [14, 11], [7, 16], [12, 18], [17, 17], [5, 23], [11, 23], [17, 23]] as const).entries())
      box(brush, BULBS[index % BULBS.length]!, x, y, 2, 2)
    box(brush, PLUM, 10, 0, 5, 5)
    box(brush, YELLOW, 11, 1, 3, 3)
  })
}

/** Holly, berries and a bow, 14 square. For a door. */
export function paintWreath() {
  return picture(15, 16, (brush) => {
    roundThing(brush, FIR.face, 0, 0, 15, 15)
    for (let leaf = 0; leaf < 12; leaf++) {
      const angle = leaf / 12 * Math.PI * 2
      const [x, y] = [Math.round(7 + Math.cos(angle) * 5), Math.round(7 + Math.sin(angle) * 5)]
      box(brush, leaf % 3 === 0 ? CORAL : FIR.light, x, y, leaf % 3 === 0 ? 2 : 1, leaf % 3 === 0 ? 2 : 1)
    }
    oval(brush, PLUM, 4, 4, 7, 7)
    brush.clearRect(5, 5, 5, 5)
    box(brush, PLUM, 4, 11, 7, 5)
    box(brush, CORAL, 5, 12, 2, 3)
    box(brush, CORAL, 8, 12, 2, 3)
    box(brush, YELLOW, 7, 12, 1, 2)
  })
}

const bulbsOn = (wide: number) => Math.floor((wide - 6) / 10)

/** Coloured bulbs on a wire, `wide` across. Over a street, or along a gutter with no sag at all. */
export function paintLights(wide: number, sag: number) {
  return picture(wide, sag + 8, (brush) => {
    for (let x = 0; x < wide; x++)
      box(brush, '#33285A', x, 1 + hangs(x / wide, sag), 1, 1)
    for (let bulb = 0; bulb < bulbsOn(wide); bulb++) {
      const x = 6 + bulb * 10
      const y = 2 + hangs(x / wide, sag)
      box(brush, PLUM, x - 1, y, 4, 5)
      box(brush, BULBS[bulb % BULBS.length]!, x, y + 1, 2, 3)
      box(brush, '#FFFFFF', x, y + 1, 1, 1)
    }
  })
}

/** The same bulbs, shining. 3 frames, a third of them resting in each. */
export function paintLightsLit(wide: number, sag: number, frame: number) {
  return picture(wide, sag + 8, (brush) => {
    for (let bulb = 0; bulb < bulbsOn(wide); bulb++) {
      const x = 6 + bulb * 10
      const y = 2 + hangs(x / wide, sag)
      if (bulb % 3 === frame)
        continue
      box(brush, `${GLOWS[bulb % GLOWS.length]!}66`, x - 2, y, 6, 5)
      box(brush, GLOWS[bulb % GLOWS.length]!, x, y + 1, 2, 3)
    }
  })
}

/** Built on the first of January. A bit less of him every day, until there is a hat. 28 by 36, `day` 1 to 7. */
export function paintSnowman(day: number) {
  return picture(32, 38, (brush) => {
    const gone = day - 1
    shade(brush, 2, 33, 28, 5)
    if (day === 7) {
      oval(brush, SNOW.shade, 1, 31, 30, 6)
      oval(brush, SNOW.face, 3, 31, 24, 4)
      hat(brush, 8, 24)
      carrot(brush, 22, 32)
      return
    }
    const body = { wide: 24 - gone * 2, tall: 20 - gone * 2 }
    const head = { wide: 16 - Math.floor(gone * 1.4), tall: 14 - Math.floor(gone * 1.4) }
    // He leans, towards the end of the week.
    const lean = Math.floor(gone / 2)
    const bodyTop = 35 - body.tall
    const headTop = bodyTop - head.tall + 4
    const [bodyX, headX] = [16 - body.wide / 2, Math.round(16 - head.wide / 2) + lean]
    if (gone > 1)
      oval(brush, SNOW.face, 1, 31, 30, 6)
    ball(brush, bodyX, bodyTop, body.wide, body.tall)
    ball(brush, headX, headTop, head.wide, head.tall)
    line(brush, PLUM, bodyX - 4, bodyTop + 2, bodyX + 2, bodyTop + 7)
    line(brush, PLUM, bodyX + body.wide - 2, bodyTop + 7, bodyX + body.wide + 3, bodyTop + 3)
    for (const button of [6, 10])
      box(brush, PLUM, 16, bodyTop + button, 2, 2)
    // A scarf, then a face, then the hat.
    box(brush, PLUM, headX + 1, bodyTop, head.wide - 2, 4)
    box(brush, CORAL, headX + 2, bodyTop, head.wide - 4, 3)
    box(brush, CORAL, headX + 3, bodyTop + 3, 3, 5)
    const eyes = headTop + Math.floor(head.tall / 2) - 2
    box(brush, PLUM, headX + Math.floor(head.wide / 2) - 3, eyes, 2, 2)
    box(brush, PLUM, headX + Math.floor(head.wide / 2) + 2, eyes, 2, 2)
    carrot(brush, headX + Math.floor(head.wide / 2), eyes + 3)
    hat(brush, headX + Math.floor(head.wide / 2) - 7, headTop - 7)
  })
}

function ball(brush: Brush, x: number, y: number, wide: number, tall: number) {
  roundThing(brush, SNOW.shade, x, y, wide, tall)
  oval(brush, SNOW.face, x + 1, y + 1, wide - 4, tall - 4)
  oval(brush, SNOW.top, x + 3, y + 2, Math.round(wide * 0.5), Math.round(tall * 0.4))
}

function carrot(brush: Brush, x: number, y: number) {
  box(brush, '#E8843A', x, y, 5, 2)
  box(brush, '#C4603C', x + 3, y + 1, 3, 1)
}

function hat(brush: Brush, x: number, y: number) {
  outlined(brush, '#5A5280', x + 3, y, 10, 9)
  box(brush, '#7B73A3', x + 4, y + 1, 2, 6)
  box(brush, TEAL, x + 4, y + 5, 8, 2)
  outlined(brush, '#5A5280', x, y + 7, 16, 4)
}

/** Leaning on something, still wet: 26 by 22. */
export function paintSledge() {
  return picture(28, 23, (brush) => {
    shade(brush, 1, 19, 26, 4)
    for (const [x, y] of [[2, 14], [6, 18]] as const) {
      line(brush, PLUM, x, y, x + 18, y - 12, 4)
      line(brush, CORAL, x + 1, y + 1, x + 18, y - 11, 2)
    }
    for (let slat = 0; slat < 4; slat++) {
      const [x, y] = [5 + slat * 5, 12 - Math.round(slat * 3.3)]
      line(brush, PLUM, x, y - 1, x + 4, y + 5, 4)
      line(brush, '#E0B87C', x + 1, y, x + 5, y + 5, 2)
    }
    line(brush, CREAM, 23, 2, 26, 9)
    line(brush, CREAM, 26, 9, 22, 15)
  })
}

/** Under a gutter, `width` across and no two the same length. */
export function paintIcicles(width: number) {
  return picture(width, 10, (brush) => {
    for (let x = 0; x < width - 2; x += 3 + Math.floor(scatter(x, 1, 871) * 5)) {
      const long = 3 + Math.floor(scatter(x, 2, 872) * 7)
      box(brush, '#8FB4D4', x, 0, 3, Math.ceil(long * 0.6))
      box(brush, '#DDF0FA', x, 0, 2, Math.ceil(long * 0.6))
      box(brush, '#DDF0FA', x + 1, 0, 1, long)
      box(brush, '#FFFFFF', x, 0, 1, Math.ceil(long * 0.5))
    }
  })
}

/** Thin, and cracked where somebody has tried it with a stick: `width` by `height`, for the floor. */
export function paintIce(width: number, height: number) {
  return picture(width, height, (brush) => {
    oval(brush, '#8FB0C8', 0, 0, width, height)
    oval(brush, '#CFE6F0', 1, 0, width - 2, height - 1)
    oval(brush, '#E6F4F9', 3, 1, Math.round(width * 0.6), Math.round(height * 0.5))
    const [x, y] = [Math.round(width * 0.62), Math.round(height * 0.55)]
    for (const [toX, toY] of [[-9, -3], [8, -3], [-4, 3], [9, 2]] as const)
      line(brush, '#7FA2BC', x, y, x + toX, y + toY)
    box(brush, '#4F7A96', x, y, 2, 1)
  })
}

/** On a handle, a post or a wall, and looking at you: 11 by 11, and with a hop, 2 looks. */
export function paintRobin(isLooking: boolean) {
  return picture(12, 12, (brush) => {
    stamp(brush, isLooking
      ? ['..KKKK....', '.KBBBBK...', 'KYRRKBBK..', '.KRRRBBBK.', '.KRRRBBBBK', '.KRRWBBbKK', '..KWWWKK..', '...KKK....', '...k.k....']
      : ['...KKKK...', '..KBBBBK..', '.KBBKRRYK.', '.KBBBRRK..', 'KBBBBRRK..', 'KKbBBWRK..', '..KKWWWK..', '....KKK...', '....k.k...'], { K: PLUM, B: '#8A6B4A', b: '#5B4632', R: '#E8622E', W: CREAM, Y: '#C98622', k: '#5B3426' }, 1, 2)
  })
}
