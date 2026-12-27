import type { Brush } from '../../paint'
import { hillTurf, planks } from '../../kit/ground'
import { writeMiddle } from '../../kit/letters'
import { line, oval, roundThing, stones } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'

/** Nether Creak's last scene, from close to: the wheel, the frogs, a drawing, and a wire going over a hill. */

/** Whole pixels along a line at an angle, for spokes and paddles. */
function spoke(brush: Brush, colour: string, x: number, y: number, angle: number, from: number, to: number, thick: number) {
  const half = Math.floor(thick / 2)
  line(brush, colour, x + Math.cos(angle) * from - half, y + Math.sin(angle) * from - half, x + Math.cos(angle) * to - half, y + Math.sin(angle) * to - half, thick)
}

/** A hoop, `out` across its middle and `thick` deep, lit from the top left. */
function hoop(brush: Brush, x: number, y: number, out: number, thick: number, [face, light, dark]: readonly [string, string, string]) {
  for (let down = -out - 1; down <= out + 1; down++) {
    for (const [far, near, tone] of [[out + 1, out - thick - 1, PLUM], [out, out - thick, face]] as const) {
      if (Math.abs(down) > far)
        continue
      const wide = Math.sqrt(far * far - down * down)
      const gap = Math.abs(down) < near ? Math.sqrt(near * near - down * down) : 0
      for (const side of [-1, 1])
        box(brush, tone, Math.round(side < 0 ? x - wide : x + gap), y + down, Math.max(1, Math.round(wide - gap)), 1)
    }
    if (Math.abs(down) < out - 2) {
      const wide = Math.sqrt((out - 1) ** 2 - down * down)
      box(brush, light, Math.round(x - wide), y + down, 2, 1)
      box(brush, dark, Math.round(x + wide) - 2, y + down, 2, 1)
    }
  }
}

const PADDLES = 12
export const BIG_FRAMES = 12
const WOOD = ['#8A5A3C', '#B87A52', '#6E4530'] as const
/** Which are new, which is to say yours. */
const NEW = [1, 2, 5, 9]

/** The wheel as tall as the picture lets it be. `frame` is how far to the next paddle, out of twelve. */
export function paintBigWheel(size: number, frame: number) {
  const middle = Math.floor(size / 2)
  const out = middle - 12
  const turned = frame / BIG_FRAMES * Math.PI * 2 / PADDLES
  return picture(size, size, (brush) => {
    for (let paddle = 0; paddle < PADDLES; paddle++) {
      const angle = paddle / PADDLES * Math.PI * 2 + turned
      // The new ones are only told apart while it is still: round and round, they are all of them yours.
      const isNew = NEW.includes(paddle)
      spoke(brush, PLUM, middle, middle, angle, out - 16, out + 11, 11)
      spoke(brush, isNew ? '#E8641C' : '#9C6242', middle, middle, angle, out - 15, out + 10, 9)
      spoke(brush, isNew ? '#FFA765' : '#C99A5B', middle - 2, middle - 2, angle, out - 14, out + 8, 3)
    }
    hoop(brush, middle, middle, out, 8, WOOD)
    hoop(brush, middle, middle, Math.round(out * 0.62), 5, ['#7A4A33', '#A2683A', '#5B3426'])
    for (let arm = 0; arm < 6; arm++) {
      const angle = arm / 6 * Math.PI * 2 + turned
      spoke(brush, PLUM, middle, middle, angle, 8, out - 6, 10)
      spoke(brush, '#A2683A', middle, middle, angle, 8, out - 6, 8)
      spoke(brush, '#C98B56', middle - 2, middle - 2, angle, 8, out - 8, 2)
      const [boltX, boltY] = [middle + Math.cos(angle) * out * 0.58, middle + Math.sin(angle) * out * 0.58]
      box(brush, PLUM, Math.round(boltX) - 2, Math.round(boltY) - 2, 4, 4)
      box(brush, '#C9CED8', Math.round(boltX) - 1, Math.round(boltY) - 1, 2, 2)
    }
    roundThing(brush, '#5A5280', middle - 15, middle - 15, 31, 31)
    roundThing(brush, '#98A1B3', middle - 9, middle - 9, 19, 19)
    oval(brush, '#C9CED8', middle - 7, middle - 7, 9, 9)
  })
}

/** Behind the wheel: the side of the mill, the trough over it, and the pit it goes down into. `x`, `y` is the middle of the wheel. */
export function paintWheelSide(width: number, height: number, x: number, y: number, size: number) {
  const out = Math.floor(size / 2)
  return picture(width, height, (brush) => {
    box(brush, '#A9D6E8', 0, 0, width, height)
    box(brush, '#C8E6EF', 0, Math.round(height * 0.16), width, Math.round(height * 0.4))
    // The hill behind, and a hedge on it.
    for (let across = 0; across < width; across++) {
      const top = y - 24 + Math.round(Math.sin(across / 60) * 9)
      box(brush, '#7FBB55', across, top, 1, height)
      box(brush, '#5B9A3F', across, top, 1, 2 + Math.round(scatter(Math.floor(across / 4), 1, 511) * 5))
    }
    const wall = x + Math.round(out * 0.34)
    stones(brush, wall, y - 18, width - wall, height, { width: 26, height: 13 }, { gap: '#978DA0', faces: ['#B9AFBC', '#B9AFBC', '#C4BBC7', '#A9A0B0'], light: '#D3CBD5' }, 513)
    box(brush, '#F6E7C8', wall, 0, width - wall, y - 18)
    for (let board = 0; board < y - 18; board += 9)
      box(brush, '#E2CDA2', wall, board, width - wall, 1)
    box(brush, PLUM, wall - 1, 0, 2, height)
    shade(brush, wall + 1, 0, out, height, 0.14)
    // Water in the pit, with the shade of the wheel on it.
    box(brush, '#35797F', 0, y + out - 16, width, height)
    for (let streak = 0; streak < 60; streak++)
      box(brush, streak % 5 === 0 ? '#CDEDE0' : '#55A5A2', Math.floor(scatter(streak, 1, 515) * width), y + out - 12 + Math.floor(scatter(streak, 2, 515) * 90), 7 + streak % 11, 1)
    const trough = y - out - 6
    outlined(brush, '#8A5A3C', -2, trough, x + 10, 13)
    box(brush, '#B87A52', 0, trough + 1, x + 7, 2)
    box(brush, '#3E8C8E', 0, trough - 1, x + 5, 3)
    for (let strap = 14; strap < x; strap += 38)
      box(brush, '#98A1B3', strap, trough, 5, 13)
  })
}

/** Down the front of it, for as long as this has been going. Nothing at first. Drawn straight on, because no two moments are the same. */
export function paintFall(brush: Brush, x: number, y: number, size: number, since: number, isCalm: boolean) {
  const out = Math.floor(size / 2)
  const drop = isCalm ? 1 : Math.min(1, since / 1.1)
  const run = isCalm ? 0 : since * 90
  for (let strand = 0; strand < 26; strand++) {
    // It comes off the trough, over the top paddle, and down the side.
    const angle = -Math.PI / 2 - strand / 26 * 0.12
    const long = Math.PI * 0.74 * drop
    for (let step = 0; step < 120 * drop; step++) {
      const along = angle - step / 120 / drop * long
      const roll = (step * 2 + strand * 17 - run + 90000) % 46
      if (roll > 36)
        continue
      const far = out - 11 + strand * 0.62
      box(brush, roll < 8 ? '#FFFFFF' : roll < 22 ? '#CDEDE0' : '#8FCFD0', Math.round(x + Math.cos(along) * far), Math.round(y + Math.sin(along) * far), 2, 3)
    }
  }
  if (drop < 1)
    return
  for (let splash = 0; splash < 22; splash++) {
    const up = isCalm ? 6 + splash % 4 * 3 : Math.abs(Math.sin(since * 5 + splash * 1.7)) * 16
    box(brush, '#FFFFFF', x - Math.round(out * 0.86) + splash * 3, Math.round(y + out - 12 - up), 3, 2)
  }
}

/** Two boards along the bottom, for four people to stand on with their backs to you. */
export function paintLedge(width: number) {
  return picture(width, 26, (brush) => {
    planks(brush, 0, 0, width, 22)
    box(brush, '#E3B878', 0, 0, width, 2)
    box(brush, PLUM, 0, 22, width, 2)
    shade(brush, 0, 24, width, 2, 0.4)
  })
}

// ---- The frogs ----

const FROG = { wide: 34, tall: 26 }
/** One of the twelve, from close to, on his pad: 44 by 40. They have all got the same expression. */
export function paintBigFrog(which: number, isShut: boolean) {
  const [face, light, dark] = which % 4 === 1 ? ['#5B9A3F', '#B4E07F', '#3F732E'] as const : ['#48B06E', '#7FD48E', '#2F8A57'] as const
  return picture(46, 42, (brush) => {
    oval(brush, '#2A5F68', 0, 24, 46, 18)
    oval(brush, '#2F8A57', 1, 23, 44, 16)
    oval(brush, '#48B06E', 5, 24, 30, 9)
    const [x, y] = [6, 5]
    for (const side of [x - 1, x + FROG.wide - 10])
      roundThing(brush, dark, side, y + 15, 11, 11)
    roundThing(brush, face, x + 2, y + 5, FROG.wide - 4, FROG.tall - 5)
    oval(brush, light, x + 5, y + 7, 16, 6)
    oval(brush, '#EAF6E8', x + 8, y + 17, FROG.wide - 16, 8)
    for (const eye of [x + 3, x + 20]) {
      roundThing(brush, face, eye, y - 4, 12, 13)
      if (isShut) {
        box(brush, PLUM, eye + 2, y + 3, 8, 1)
        continue
      }
      oval(brush, '#FFFDF4', eye + 2, y - 2, 8, 9)
      oval(brush, PLUM, eye + 4, y - 1, 5, 6)
      box(brush, '#FFFFFF', eye + 5, y, 2, 2)
    }
    // A very wide mouth, with nothing to add.
    for (let across = 0; across < 22; across++)
      box(brush, PLUM, x + 6 + across, y + 13 + Math.round(Math.sin(across / 21 * Math.PI) * 2), 1, 1)
  })
}

/** What they sit on: the pond at the end where the light is, going past. */
export function paintFrogWater(brush: Brush, width: number, height: number, along: number) {
  box(brush, '#3E8C8E', 0, 0, width, height)
  for (let row = 0; row * 7 < height; row++) {
    for (let cell = -1; cell * 52 < width + 52; cell++) {
      const roll = scatter(cell, row, 517)
      if (roll < 0.62)
        box(brush, roll < 0.08 ? '#CDEDE0' : roll < 0.4 ? '#55A5A2' : '#35797F', Math.round(cell * 52 + scatter(cell, row, 518) * 40 + along % 52), row * 7 + 2, 8 + Math.floor(roll * 26), 1)
    }
  }
}

// ---- The drawing ----

export const FROG_DRAWING = { wide: 154, tall: 170 }
/** From life. He held very still. Squared paper, a pencil, and every size there is. */
export function paintFrogDrawing() {
  return picture(158, 176, (brush) => {
    shade(brush, 4, 5, 154, 171, 0.24)
    outlined(brush, '#FFFDF4', 0, 0, FROG_DRAWING.wide, FROG_DRAWING.tall)
    for (let square = 9; square < 152; square += 10)
      box(brush, '#DCEBF2', square, 1, 1, 168)
    for (let square = 9; square < 168; square += 10)
      box(brush, '#DCEBF2', 1, square, 152, 1)
    sketchedFrog(brush)
    sizes(brush)
    // Tried out first in the corner, in fives.
    for (const [bundle, x] of [14, 30, 46].entries()) {
      for (let stroke = 0; stroke < (bundle < 2 ? 4 : 2); stroke++)
        line(brush, '#5A5280', x + stroke * 3, 12, x + stroke * 3 - 1, 22)
      if (bundle < 2)
        line(brush, '#5A5280', x - 3, 20, x + 11, 14)
    }
    writeMiddle(brush, 'He counts', 0, 156, FROG_DRAWING.wide, '#2F8A57')
  })
}

function sketchedFrog(brush: Brush) {
  const [x, y] = [77, 82]
  // Coloured in with whatever was in the ferry.
  oval(brush, '#B4E07F', x - 44, y - 24, 88, 62)
  for (const side of [-1, 1]) {
    oval(brush, '#B4E07F', x + side * 24 - 15, y - 42, 30, 30)
    oval(brush, '#7FD48E', x + side * 40 - 14, y + 12, 28, 28)
  }
  const ink = '#2F6B4A'
  outline(brush, ink, x, y + 7, 44, 31)
  for (const side of [-1, 1]) {
    outline(brush, ink, x + side * 24, y - 28, 15, 14)
    outline(brush, ink, x + side * 24, y - 28, 5, 5)
    box(brush, PLUM, x + side * 24 - 2, y - 30, 5, 5)
    line(brush, ink, x + side * 28, y + 36, x + side * 48, y + 42, 2)
    line(brush, ink, x + side * 48, y + 42, x + side * 30, y + 43, 2)
  }
  line(brush, ink, x - 26, y - 8, x - 10, y - 3, 2)
  line(brush, ink, x - 10, y - 3, x + 10, y - 3, 2)
  line(brush, ink, x + 10, y - 3, x + 26, y - 8, 2)
  // The dial in the middle of him, with twelve on it, and the hand is on twelve.
  roundThing(brush, '#FFFDF4', x - 18, y + 1, 37, 37)
  outline(brush, CORAL, x, y + 19, 18, 18)
  for (let mark = 0; mark < 12; mark++) {
    const angle = mark * Math.PI / 6
    box(brush, PLUM, Math.round(x + Math.sin(angle) * 14) - 1, Math.round(y + 19 - Math.cos(angle) * 14) - 1, mark % 3 === 0 ? 3 : 2, mark % 3 === 0 ? 3 : 2)
  }
  line(brush, CORAL, x, y + 19, x, y + 8, 2)
  box(brush, PLUM, x - 1, y + 18, 3, 3)
}

/** Round and round with a pencil, twice, and not quite in the same place. */
function outline(brush: Brush, colour: string, x: number, y: number, wide: number, tall: number) {
  for (let step = 0; step < 300; step++) {
    const angle = step / 300 * Math.PI * 4
    const loose = step < 150 ? 0 : 0.7
    box(brush, colour, Math.round(x + Math.cos(angle) * (wide + loose)), Math.round(y + Math.sin(angle) * (tall - loose)), 2, 2)
  }
}

/** Measured by somebody who usually measures in yards. */
function sizes(brush: Brush) {
  const ink = '#4B6BE0'
  box(brush, ink, 30, 141, 95, 1)
  for (const end of [30, 124])
    box(brush, ink, end, 138, 1, 7)
  box(brush, '#FFFDF4', 66, 137, 22, 9)
  writeMiddle(brush, '72', 65, 139, 24, ink)
  box(brush, ink, 14, 40, 1, 86)
  for (const end of [40, 125])
    box(brush, ink, 11, end, 7, 1)
  box(brush, '#FFFDF4', 7, 78, 14, 9)
  writeMiddle(brush, '64', 7, 80, 14, ink)
  line(brush, ink, 96, 96, 128, 56)
  writeMiddle(brush, '28', 124, 46, 16, ink)
}

/** Whoever is holding it: four fingers over a bottom corner, and the end of a wet sleeve. 52 wide. */
export function paintOskHand(side: number) {
  return picture(52, 160, (brush) => {
    const inner = side < 0 ? 25 : 27
    line(brush, PLUM, inner + side * 6, 170, inner, 36, 27)
    line(brush, '#2B9C8F', inner + side * 6, 170, inner, 36, 24)
    outlined(brush, CREAM, inner - 13, 30, 28, 9)
    for (let drip = 0; drip < 3; drip++)
      box(brush, '#1E7470', inner - 9 + drip * 8, 44 + drip % 2 * 5, 3, 7)
    for (const finger of [0, 1, 2, 3])
      roundThing(brush, finger === 3 ? '#CF8A70' : '#F0B898', side < 0 ? 22 : 7, 3 + finger * 8, 24, 11)
  })
}

// ---- The wire ----

/** Up from the village, over the top, and down to the mill at the right. */
const hillAt = (x: number, width: number, ground: number) => Math.round(ground + 26 - Math.sin(Math.min(1, x / width * 1.12 + 0.02) * Math.PI) * 58)

/** The other side of the hill, with the pond at the back of you and your own roof a long way off. */
export function paintHill(width: number, height: number, ground: number) {
  return picture(width, height, (brush) => {
    for (const [from, colour] of [[0, '#8FC7E0'], [0.2, '#A9D6E8'], [0.42, '#C8E6EF'], [0.6, '#F6E7C8']] as const)
      box(brush, colour, 0, Math.round(ground * from), width, height)
    // The sea, and the lighthouse, and a village about as big as your thumb.
    box(brush, '#5FBBD6', 0, ground - 26, width, 30)
    box(brush, '#D8F3F8', 0, ground - 26, width, 1)
    outlined(brush, CREAM, 12, ground - 48, 5, 23)
    box(brush, CORAL, 13, ground - 41, 3, 4)
    box(brush, YELLOW, 13, ground - 47, 3, 3)
    for (const [index, colour] of [CORAL, '#4F6FD0', '#C4603C', '#2B8C7E', CORAL, '#5A5280', '#4F6FD0'].entries()) {
      const x = 24 + index * 11
      const y = ground - 14 + index % 3 * 4
      outlined(brush, CREAM, x, y - 7, 9, 8)
      box(brush, PLUM, x - 1, y - 11, 11, 5)
      box(brush, colour, x, y - 10, 9, 3)
      box(brush, '#6FA9C9', x + 3, y - 5, 2, 2)
    }
    // Yours, with the window lit, because something in there is going like anything.
    box(brush, '#FFE08A', 38, ground - 15, 4, 4)
    for (let across = 0; across < width; across++) {
      const top = hillAt(across, width, ground)
      hillTurf(brush, across, top, 1, height - top)
      box(brush, '#48B06E', across, top, 1, 2)
    }
    for (let tuft = 0; tuft < 40; tuft++) {
      const x = Math.floor(scatter(tuft, 1, 519) * width)
      const y = hillAt(x, width, ground) + 14 + Math.floor(scatter(tuft, 2, 519) ** 2 * 120)
      box(brush, tuft % 3 === 0 ? '#FFE08A' : '#FFFFFF', x, y, 2, 2)
      box(brush, '#2F8A57', x, y + 2, 1, 2)
    }
  })
}

const POLES = 5
const POLE = 44
function poleAt(pole: number, width: number, ground: number) {
  const x = Math.round(width * (0.09 + pole / (POLES - 1) * 0.84))
  return { x, y: hillAt(x, width, ground) + 8 + pole * 3, tall: POLE + pole * 7 }
}

/** The poles, the wire, and what is going along it: `along` runs from 0 to 1, from the mill to you. */
export function paintWire(brush: Brush, width: number, ground: number, along: number | null) {
  const tops: { x: number, y: number }[] = []
  for (let pole = 0; pole < POLES; pole++) {
    const { x, y, tall } = poleAt(pole, width, ground)
    outlined(brush, '#7A4A33', x - 2, y - tall, 4 + Math.floor(pole / 3), tall)
    outlined(brush, '#8A5A3C', x - 9, y - tall + 4, 18, 4)
    for (const cup of [x - 8, x + 5])
      outlined(brush, CREAM, cup, y - tall, 4, 5)
    tops.push({ x, y: y - tall + 1 })
  }
  const spots: { x: number, y: number }[] = []
  tops.slice(1).forEach((to, index) => {
    const from = tops[index]!
    for (let x = from.x; x < to.x; x++) {
      const part = (x - from.x) / (to.x - from.x)
      spots.push({ x, y: Math.round(from.y + (to.y - from.y) * part + 36 * part * (1 - part)) })
    }
  })
  for (const { x, y } of spots)
    box(brush, PLUM, x, y, 1, 2)
  if (along === null)
    return
  for (const late of [0, 0.34, 0.67]) {
    const { x, y } = spots[Math.floor((1 - (along + late) % 1) * (spots.length - 1))]!
    oval(brush, 'rgba(255, 224, 138, 0.5)', x - 6, y - 6, 13, 13)
    roundThing(brush, '#FFE08A', x - 3, y - 3, 7, 7)
    box(brush, '#FFFFFF', x - 1, y - 1, 2, 2)
  }
}
