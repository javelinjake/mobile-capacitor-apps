import type { Brush } from '../../paint'
import { writeMiddle } from '../../kit/letters'
import { line, oval, roundThing, stones } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'

/** The clock striking, from close to. Each of these is painted round its own middle, on a page as big as it is given. */

const SKIN = { fair: '#F3C6A0', fairDark: '#D99E78', tan: '#7A4B33', tanDark: '#573322', blush: '#94523C', tanLight: '#A9724F', bea: '#B87A52', beaDark: '#94593C' }
const GOLD = ['rgba(255, 226, 138, 0.16)', 'rgba(255, 226, 138, 0.2)', 'rgba(255, 243, 196, 0.26)'] as const

/** Light in three steps, the way every lamp in the village does it. */
function warmth(brush: Brush, x: number, y: number, reach: number) {
  for (const [step, colour] of GOLD.entries()) {
    const far = Math.round(reach * (1 - step * 0.27))
    oval(brush, colour, x - far, y - far, far * 2, far * 2)
  }
}

// ---- A cup and saucer ----

const CUP = { wide: 92, tall: 58 }

/** Hilda from the chin to the waist, holding it in both hands. */
export function paintHoldingCup(width: number, height: number, x: number, y: number) {
  return picture(width, height, (brush) => {
    box(brush, '#4F8FCB', 0, 0, width, height)
    for (let fold = 0; fold < width; fold += 17)
      box(brush, '#33669B', fold + (fold % 2) * 5, 0, 2, height)
    // The apron, with a pocket that has a spare lid in it.
    outlined(brush, CREAM, x - 62, -2, 124, height + 4)
    for (let stripe = -54; stripe < 60; stripe += 12)
      box(brush, '#F0E2C4', x + stripe, 0, 4, height)
    outlined(brush, '#F4E8CF', x - 34, y + 74, 68, height)
    roundThing(brush, '#8FD6CC', x - 12, y + 62, 30, 22)
    outlined(brush, '#F4E8CF', x - 34, y + 76, 68, 6)
    for (const side of [-1, 1])
      hand(brush, x + side * 58, y + 34, side)
    saucer(brush, x, y + 40)
    cup(brush, x, y)
  })
}

function hand(brush: Brush, x: number, y: number, side: number) {
  const { fair, fairDark } = SKIN
  // A sleeve coming in from the side, rolled up to the elbow.
  line(brush, PLUM, x + side * 250, y + 148, x + side * 8, y + 8, 30)
  line(brush, fair, x + side * 250, y + 148, x + side * 8, y + 8, 27)
  roundThing(brush, fair, x - 18, y - 12, 36, 34)
  for (const finger of [0, 1, 2])
    roundThing(brush, finger === 2 ? fairDark : fair, x - 16 - side * 6, y + 6 + finger * 7, 26, 9)
  roundThing(brush, fair, x - 12 - side * 8, y - 14, 22, 11)
}

function saucer(brush: Brush, x: number, y: number) {
  roundThing(brush, '#D8C9AC', x - 62, y + 4, 124, 26)
  roundThing(brush, CREAM, x - 62, y, 124, 26)
  oval(brush, '#F0E2C4', x - 46, y + 5, 92, 14)
  for (let spot = 0; spot < 12; spot++) {
    const angle = spot / 12 * Math.PI * 2
    box(brush, CORAL, Math.round(x + Math.cos(angle) * 53) - 1, Math.round(y + 12 + Math.sin(angle) * 9) - 1, 3, 2)
  }
}

/** The top of the tea, for laying what is in it over what is under it. */
export const TEA = { wide: 82, tall: 18 }

function cup(brush: Brush, x: number, y: number) {
  const { wide, tall } = CUP
  roundThing(brush, CORAL, x + 34, y - 2, 34, 34)
  oval(brush, CREAM, x + 42, y + 6, 18, 18)
  for (let row = 0; row < tall; row++) {
    const half = Math.round(wide / 2 * Math.sqrt(Math.max(0, 1 - (row / tall) ** 2.6 * 0.72)))
    box(brush, PLUM, x - half - 1, y - 6 + row, half * 2 + 2, 1)
    box(brush, CORAL, x - half, y - 6 + row, half * 2, 1)
    box(brush, '#F78E7C', x - half + 3, y - 6 + row, 7, 1)
    box(brush, '#B23F3A', x + half - 12, y - 6 + row, 12, 1)
  }
  for (const [spotX, spotY] of [[-24, 18], [-4, 28], [16, 16], [-14, 40], [10, 40], [-34, 30]] as const)
    roundThing(brush, CREAM, x + spotX, y + spotY, 7, 7)
  roundThing(brush, CREAM, x - 47, y - 20, 94, 28)
  oval(brush, '#B9683A', x - TEA.wide / 2, y - 6 - TEA.tall / 2, TEA.wide, TEA.tall)
}

/** What is over the lane, upside down in the tea. Lit windows go across it, and nothing else in it moves. */
export function paintInTheTea(along: number | null) {
  const { wide, tall } = TEA
  return picture(wide, tall, (brush) => {
    oval(brush, '#C97A45', 0, 0, wide, tall)
    oval(brush, '#D98F55', 6, 2, wide - 26, tall - 9)
    // Only as far as the rim, on either side.
    if (along !== null) {
      for (let x = 4; x < wide - 4; x++) {
        if ((x + 1400 - Math.floor(along)) % 14 < 9)
          box(brush, '#FFE9A8', x, 8, 1, 4)
      }
    }
    box(brush, '#FFFFFF', 14, 4, 16, 1)
    box(brush, '#FFFFFF', 34, 3, 5, 1)
  })
}

// ---- The clock ----

const FACE = 164

/** The front of the tower, with the face in the middle of it. */
export function paintClockFace(width: number, height: number, x: number, y: number) {
  return picture(width, height, (brush) => {
    stones(brush, 0, 0, width, height, { width: 46, height: 23 }, { gap: '#A89C8C', faces: ['#D9CFC0', '#D9CFC0', '#E2D8CA', '#CFC4B4'], light: '#EFE7DB' }, 471)
    shade(brush, x - FACE / 2 - 4, y - FACE / 2 + 8, FACE + 14, FACE + 8, 0.12)
    roundThing(brush, '#33456E', x - FACE / 2 - 9, y - FACE / 2 - 9, FACE + 18, FACE + 18)
    roundThing(brush, '#E9B13F', x - FACE / 2 - 3, y - FACE / 2 - 3, FACE + 6, FACE + 6)
    oval(brush, '#FFE08A', x - FACE / 2 - 1, y - FACE / 2 - 1, FACE - 30, FACE - 30)
    roundThing(brush, '#FFF8EA', x - FACE / 2 + 3, y - FACE / 2 + 3, FACE - 6, FACE - 6)
    for (let minute = 0; minute < 60; minute++) {
      const angle = minute / 60 * Math.PI * 2
      const isHour = minute % 5 === 0
      const from = isHour ? (minute % 15 === 0 ? 54 : 60) : 69
      line(brush, isHour ? PLUM : '#B9A98F', Math.round(x + Math.sin(angle) * from), Math.round(y - Math.cos(angle) * from), Math.round(x + Math.sin(angle) * 71), Math.round(y - Math.cos(angle) * 71), isHour ? 5 : 2)
    }
    // Whoever made it, in letters nobody has been up here to read.
    writeMiddle(brush, 'Cyril & Son', x - 40, y + 24, 80, '#8A7458')
  })
}

/** Both hands, FACE across. `minutes` can be a bit of a minute. */
export function paintBigHands(brush: Brush, x: number, y: number, hour: number, minutes: number) {
  for (const [turned, reach, thick, colour] of [[(hour % 12 + minutes / 60) / 12, 40, 7, PLUM], [minutes / 60, 62, 5, '#B23F3A']] as const) {
    const angle = turned * Math.PI * 2
    const at = (far: number) => [Math.round(x + Math.sin(angle) * far), Math.round(y - Math.cos(angle) * far)] as const
    line(brush, PLUM, ...at(-12), ...at(reach), thick)
    if (colour !== PLUM)
      line(brush, colour, ...at(-10), ...at(reach - 2), thick - 2)
  }
  roundThing(brush, YELLOW, x - 6, y - 6, 13, 13)
}

// ---- The bell ----

/** The top of the tower with the sun in it. */
export function paintLoft(width: number, height: number, x: number, y: number) {
  return picture(width, height, (brush) => {
    stones(brush, 0, 0, width, height, { width: 40, height: 20 }, { gap: '#6E6286', faces: ['#8E82A2', '#8E82A2', '#988CAB', '#84789A'], light: '#A79BB8' }, 473)
    warmth(brush, x, y + 20, 130)
    outlined(brush, '#8A5A3C', -4, y - 92, width + 8, 24)
    box(brush, '#B87B50', 0, y - 91, width, 6)
    for (let bolt = x % 60; bolt < width; bolt += 60)
      roundThing(brush, '#6B748A', bolt - 5, y - 84, 10, 10)
  })
}

const BELL = { tall: 104, shoulder: 26, lip: 62 }

/** Hung from its beam, leaning by `lean` pixels at the bottom of it. The clapper leans the other way. */
export function paintBigBell(brush: Brush, x: number, y: number, lean: number) {
  const top = y - 66
  const at = (row: number) => Math.round(x + lean * (row / BELL.tall) ** 1.2)
  outlined(brush, '#6E4530', x - 34, top - 14, 68, 20)
  for (const strap of [-22, 14])
    outlined(brush, '#6B748A', x + strap, top - 10, 9, 26)
  const foot = { x: Math.round(x - lean * 0.5), y: top + BELL.tall + 18 }
  line(brush, PLUM, x, top + 60, foot.x, foot.y, 10)
  line(brush, '#98A1B3', x, top + 60, foot.x, foot.y, 6)
  roundThing(brush, '#6B748A', foot.x - 14, foot.y - 10, 28, 28)
  oval(brush, '#C9CED8', foot.x - 8, foot.y - 6, 8, 7)
  for (let row = 0; row < BELL.tall; row++) {
    const part = row / BELL.tall
    const half = Math.round(part < 0.14 ? 14 + part / 0.14 * (BELL.shoulder - 6) : part < 0.7 ? 34 + (part - 0.14) * 16 : 43 + ((part - 0.7) / 0.3) ** 1.7 * (BELL.lip - 43))
    const middle = at(row)
    box(brush, PLUM, middle - half - 1, top + 8 + row, half * 2 + 2, 1)
    box(brush, '#D79A3E', middle - half, top + 8 + row, half * 2, 1)
    box(brush, '#F2C870', middle - Math.round(half * 0.78), top + 8 + row, Math.round(half * 0.4), 1)
    box(brush, '#FFF0B8', middle - Math.round(half * 0.68), top + 8 + row, Math.round(half * 0.12), 1)
    box(brush, '#A8702A', middle + Math.round(half * 0.42), top + 8 + row, Math.round(half * 0.58), 1)
    if (row === 22 || row === 26 || row === 78)
      box(brush, 'rgba(94, 58, 20, 0.6)', middle - half, top + 8 + row, half * 2, 1)
  }
  outlined(brush, '#F2C870', at(BELL.tall) - BELL.lip - 2, top + 6 + BELL.tall, BELL.lip * 2 + 4, 7)
}

/** One ring of sound going out, a pixel at a time, fainter as it goes. `share` is how far, from 0 to 1. */
export function paintRing(brush: Brush, x: number, y: number, share: number) {
  const far = 60 + share * 180
  brush.globalAlpha = Math.max(0, 0.75 * (1 - share))
  for (let step = 0; step < 90; step++) {
    const angle = step / 90 * Math.PI * 2
    box(brush, '#FFF3C4', Math.round(x + Math.cos(angle) * far) - 1, Math.round(y + Math.sin(angle) * far * 0.8) - 1, 3, 3)
  }
  brush.globalAlpha = 1
}

/** Two pigeons who disagree with it, 22 by 14, leaving. */
export function paintFlying(isUp: boolean) {
  return picture(24, 18, (brush) => {
    roundThing(brush, '#8E99C0', 4, 7, 14, 7)
    roundThing(brush, '#6E76A8', 15, 5, 7, 7)
    box(brush, YELLOW, 21, 8, 2, 1)
    box(brush, PLUM, 19, 7, 1, 1)
    line(brush, PLUM, 10, 9, 5, isUp ? 1 : 15, 4)
    line(brush, '#A9B4D6', 10, 9, 6, isUp ? 2 : 14, 2)
  })
}

// ---- Cyril ----

export type Listening = 'oh' | 'mine' | 'voice'

/** Cyril, from the top of his head to his collar, with a hand to his ear. */
export function paintCyril(width: number, height: number, x: number, y: number, look: Listening, isBlinking: boolean) {
  const { tan, tanDark, tanLight, blush } = SKIN
  const isShut = look === 'voice' || isBlinking
  return picture(width, height, (brush) => {
    box(brush, '#F6C98A', 0, 0, width, height)
    for (let band = 0; band * 26 < height; band++)
      box(brush, ['#FFE3A8', '#FCD798', '#F9CF90'][band % 3]!, 0, band * 26, width, 26)
    warmth(brush, x + 20, y - 30, 150)
    // The coat his dad wound the clock in, with a pencil in the pocket.
    roundThing(brush, '#A97B4F', x - 78, y + 50, 156, height)
    outlined(brush, '#7E5735', x + 28, y + 84, 28, 60)
    outlined(brush, YELLOW, x + 38, y + 68, 6, 24)
    outlined(brush, CREAM, x - 22, y + 48, 44, 26)
    for (const side of [-1, 1])
      line(brush, '#7E5735', x + side * 34, y + 52, x + side * 8, y + 92, 9)
    // White over both ears, and nothing on top.
    for (const [across, down, size] of [[-56, -8, 26], [-60, 8, 24], [-52, 22, 22], [32, -8, 26], [36, 8, 24], [30, 22, 22]] as const)
      roundThing(brush, '#EDEAEE', x + across, y + down, size, size)
    roundThing(brush, tan, x - 46, y - 52, 92, 108)
    oval(brush, tanLight, x - 26, y - 46, 34, 16)
    oval(brush, tanDark, x - 26, y + 38, 52, 14)
    oval(brush, tan, x - 28, y + 32, 56, 15)
    for (const across of [-40, 22])
      oval(brush, blush, x + across, y + 16, 19, 12)
    for (const across of [-52, 34]) {
      for (const down of [0, 12, 24])
        oval(brush, '#EDEAEE', x + across, y + down - 6, 17, 17)
    }
    // A thought about it, along his forehead.
    for (const [down, long] of [[-30, 34], [-24, 26]] as const)
      box(brush, tanDark, x - long / 2, y + down - (look === 'oh' ? 2 : 0), long, 1)
    glasses(brush, x, y, look, isShut)
    roundThing(brush, tan, x - 7, y + 6, 14, 16)
    box(brush, tanLight, x - 3, y + 9, 4, 5)
    mouth(brush, x, y + 34, look)
    cuppedHand(brush, x + 56, y + 14)
  })
}

function glasses(brush: Brush, x: number, y: number, look: Listening, isShut: boolean) {
  const lift = look === 'oh' ? 3 : 0
  for (const side of [-1, 1]) {
    const middle = x + side * 19
    roundThing(brush, '#F2C14E', middle - 16, y - 16, 32, 32)
    oval(brush, '#8A5A42', middle - 12, y - 12, 24, 24)
    if (isShut) {
      // Two lines, going up at the ends.
      box(brush, PLUM, middle - 7, y + 1, 14, 2)
      box(brush, PLUM, middle - 9, y - 1, 3, 2)
      box(brush, PLUM, middle + 6, y - 1, 3, 2)
    }
    else {
      oval(brush, '#FFFDF4', middle - 8, y - 8, 16, look === 'oh' ? 17 : 15)
      oval(brush, PLUM, middle - 4, y - 5, 9, 11)
      box(brush, '#FFFFFF', middle - 2, y - 4, 3, 3)
      box(brush, '#FFE9A8', middle + 1, y + 2, 2, 2)
    }
    line(brush, '#FFFFFF', middle - 11, y - 3, middle - 6, y - 10)
    // Eyebrows, which have gone up as far as they go.
    line(brush, PLUM, middle - 11, y - 21 - lift, middle + 10, y - 21 - lift - side * -1, 6)
    line(brush, '#EDEAEE', middle - 10, y - 20 - lift, middle + 9, y - 20 - lift - side * -1, 4)
  }
  box(brush, PLUM, x - 4, y - 3, 8, 5)
  box(brush, '#F2C14E', x - 4, y - 2, 8, 3)
  // It is only the light, he says.
  if (look !== 'oh') {
    for (const [across, down] of [[-30, 16], [28, 18]] as const) {
      oval(brush, '#D3EEF6', x + across, y + down, 5, 8)
      box(brush, '#FFFFFF', x + across + 1, y + down + 2, 1, 2)
    }
  }
}

function mouth(brush: Brush, x: number, y: number, look: Listening) {
  if (look === 'oh') {
    roundThing(brush, '#4A2320', x - 6, y - 5, 13, 13)
    return
  }
  const half = look === 'voice' ? 18 : 13
  for (let across = -half; across <= half; across++) {
    const down = Math.round((1 - (across / half) ** 2) * (look === 'voice' ? 7 : 4))
    box(brush, PLUM, x + across, y - 2, 1, down + 3)
    if (look === 'voice' && down > 2)
      box(brush, '#FFFDF4', x + across, y - 1, 1, Math.min(3, down - 1))
  }
}

function cuppedHand(brush: Brush, x: number, y: number) {
  const { tan, tanDark, tanLight } = SKIN
  line(brush, PLUM, x + 34, y + 84, x + 8, y + 22, 30)
  line(brush, '#A97B4F', x + 34, y + 84, x + 8, y + 22, 27)
  roundThing(brush, tan, x - 14, y - 4, 30, 32)
  for (const finger of [0, 1, 2, 3])
    roundThing(brush, finger === 3 ? tanDark : tan, x - 12 + finger * 7, y - 26 + Math.abs(finger - 1) * 3, 11, 34)
  box(brush, tanLight, x - 8, y - 20, 2, 16)
}

// ---- The drawing ----

/** A rocking horse on squared paper, by somebody of nine, with all the sizes on. */
export function paintDrawing() {
  return picture(158, 176, (brush) => {
    shade(brush, 4, 5, 154, 171, 0.24)
    outlined(brush, '#FFFDF4', 0, 0, 154, 170)
    for (let square = 9; square < 152; square += 10)
      box(brush, '#DCEBF2', square, 1, 1, 168)
    for (let square = 9; square < 168; square += 10)
      box(brush, '#DCEBF2', 1, square, 152, 1)
    sun(brush)
    horse(brush)
    sizes(brush)
    writeMiddle(brush, 'He rocks', 0, 156, 154, '#8E5BB0')
  })
}

function crayon(brush: Brush, colour: string, points: readonly (readonly [number, number])[], thick = 3) {
  return points.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = points[index]!
    line(brush, colour, fromX, fromY, x, y, thick)
    // Crayon misses bits.
    for (let speck = 0; speck < 5; speck++) {
      const part = scatter(x + speck, y, 475)
      box(brush, '#FFFDF4', Math.round(fromX + (x - fromX) * part), Math.round(fromY + (y - fromY) * part), 1, 1)
    }
  })
}

function sun(brush: Brush) {
  roundThing(brush, YELLOW, 122, 10, 22, 22)
  oval(brush, '#FFE08A', 125, 12, 10, 10)
  for (const [x, y, toX, toY] of [[116, 21, 109, 21], [120, 32, 114, 38], [133, 36, 133, 43]] as const)
    line(brush, YELLOW, x, y, toX, toY, 2)
  box(brush, PLUM, 129, 18, 2, 2)
  box(brush, PLUM, 136, 18, 2, 2)
  box(brush, PLUM, 130, 24, 7, 1)
}

function horse(brush: Brush) {
  // Coloured in first, over the lines here and there.
  oval(brush, '#F7B48A', 38, 66, 64, 34)
  oval(brush, '#F7B48A', 84, 34, 34, 24)
  line(brush, '#F7B48A', 90, 74, 94, 48, 17)
  for (const [x, y] of [[50, 74], [66, 84], [78, 72], [60, 70]] as const)
    oval(brush, '#E8604E', x, y, 7, 6)
  const purple = '#8E5BB0'
  crayon(brush, purple, [[42, 72], [50, 66], [72, 68], [84, 62], [88, 42], [96, 34], [112, 40], [118, 52], [110, 58], [100, 56], [98, 78], [92, 94], [70, 98], [48, 96], [40, 86], [42, 72]])
  crayon(brush, purple, [[90, 36], [90, 27], [96, 33]])
  crayon(brush, purple, [[50, 96], [44, 122]])
  crayon(brush, purple, [[60, 97], [60, 124]])
  crayon(brush, purple, [[84, 96], [86, 124]])
  crayon(brush, purple, [[92, 92], [100, 121]])
  crayon(brush, '#2B9C8F', [[18, 112], [34, 124], [56, 131], [78, 133], [100, 129], [118, 119], [130, 108]], 5)
  crayon(brush, '#F2B53A', [[84, 60], [78, 54], [84, 48], [79, 42], [87, 38]], 4)
  crayon(brush, '#F2B53A', [[42, 72], [32, 74], [28, 88], [32, 98]], 4)
  crayon(brush, '#E8604E', [[62, 66], [72, 58], [80, 66]], 4)
  box(brush, PLUM, 102, 42, 4, 4)
  box(brush, '#FFFFFF', 103, 42, 1, 1)
  box(brush, PLUM, 108, 52, 6, 1)
}

/** Measured with a ruler, and then again with a better ruler. */
function sizes(brush: Brush) {
  const ink = '#4B6BE0'
  box(brush, ink, 18, 143, 113, 1)
  for (const end of [18, 130])
    box(brush, ink, end, 140, 1, 7)
  box(brush, '#FFFDF4', 63, 139, 22, 9)
  writeMiddle(brush, '96', 62, 141, 24, ink)
  box(brush, ink, 10, 30, 1, 100)
  for (const end of [30, 129])
    box(brush, ink, 7, end, 7, 1)
  box(brush, '#FFFDF4', 4, 74, 14, 9)
  writeMiddle(brush, '80', 4, 76, 14, ink)
  line(brush, ink, 108, 100, 120, 92)
  writeMiddle(brush, '7', 118, 86, 14, ink)
}

/** Whoever is holding it: four fingers at a bottom corner, and a purple sleeve going down out of the picture. 52 wide. */
export function paintSmallHand(side: number) {
  const { bea, beaDark } = SKIN
  return picture(52, 160, (brush) => {
    const inner = side < 0 ? 25 : 27
    line(brush, PLUM, inner + side * 6, 170, inner, 34, 22)
    line(brush, '#8E5BB0', inner + side * 6, 170, inner, 34, 19)
    outlined(brush, '#A674C8', inner - 11, 26, 24, 9)
    for (const finger of [0, 1, 2, 3])
      roundThing(brush, finger === 3 ? beaDark : bea, side < 0 ? 24 : 8, 4 + finger * 7, 21, 9)
  })
}
