import type { Brush } from '../paint'
import { paintTrolley } from '../kit/machines'
import { areGeraniumsOut, asEvergreen } from '../kit/months'
import { bareEarth } from '../kit/nature'
import { snowOnRoof } from '../kit/roofs'
import { line, oval, roundThing } from '../kit/shapes'
import { paintBench } from '../kit/street-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** What stands about on the platform and in the signal box. */

/** The bench: sharp ends and a notice about them, rocking on its feet, or two good caps and a sparrow. */
export function paintPlatformBench(look: string) {
  return picture(38, 30, (brush) => {
    const bench = paintBench(false)
    if (look === 'flat' || look === 'tipped') {
      // One end goes down as the other comes up.
      brush.drawImage(bench, 0, 0, 17, 19, 2, look === 'flat' ? 11 : 10, 17, 19)
      brush.drawImage(bench, 17, 0, 17, 19, 19, look === 'flat' ? 10 : 11, 17, 19)
      for (const end of [2, 35]) {
        box(brush, '#EEF2F6', end, 20, 1, 5)
        box(brush, '#98A1B3', end - (end > 2 ? -1 : 1), 21, 1, 3)
      }
      box(brush, 'rgba(32, 18, 58, 0.3)', 14, 8, 12, 9)
      box(brush, '#FFE08A', 13, 6, 12, 10)
      box(brush, PLUM, 18, 8, 2, 4)
      box(brush, PLUM, 18, 13, 2, 2)
      return
    }
    brush.drawImage(bench, 2, 11)
    for (const end of [0, 33]) {
      outlined(brush, CORAL, end, 17, 5, 10)
      box(brush, '#FF9A86', end + 1, 18, 1, 7)
    }
    sparrow(brush, look === 'sat' ? 22 : 24, look === 'hop' ? 3 : 5, look === 'pecks')
  })
}

function sparrow(brush: Brush, x: number, y: number, isDown: boolean) {
  outlined(brush, '#A2683A', x, y, 8, 6)
  outlined(brush, '#C98B56', x + 5, y + (isDown ? 1 : -3), 5, 5)
  box(brush, CREAM, x + 1, y + 3, 5, 2)
  box(brush, PLUM, x + 7, y + (isDown ? 3 : -1), 1, 1)
  box(brush, YELLOW, x + 10, y + (isDown ? 4 : -1), 1, 1)
  box(brush, PLUM, x - 2, y + 1, 3, 2)
}

/** Tomasz's trolley, 36 by 32: a whistle that has been sat on, or one hung on the handle by its cord, swinging. */
export function paintWhistleTrolley(look: string) {
  return picture(40, 34, (brush) => {
    brush.drawImage(paintTrolley(), 0, 8)
    // Two boxes and a bag, for a train that is on its way.
    outlined(brush, '#E2B07A', 1, 8, 13, 12)
    box(brush, '#FBE9C7', 6, 9, 3, 10)
    if (look === 'broken') {
      box(brush, 'rgba(32, 18, 58, 0.24)', 16, 20, 11, 1)
      outlined(brush, '#C9CED8', 16, 16, 11, 4)
      box(brush, PLUM, 18, 17, 3, 1)
      box(brush, '#98A1B3', 23, 18, 3, 1)
      return
    }
    outlined(brush, '#4F8FCB', 15, 11, 10, 9)
    box(brush, '#7DB2E0', 16, 12, 8, 1)
    const swing = look === 'left' ? -1 : 0
    line(brush, '#FFF3DC', 33, 9, 35 + swing, 15, 1)
    outlined(brush, YELLOW, 31 + swing, 15, 9, 7)
    box(brush, '#FFF3C4', 32 + swing, 16, 6, 1)
    box(brush, PLUM, 35 + swing, 17, 2, 2)
    outlined(brush, YELLOW, 28 + swing, 15, 5, 4)
  })
}

/** Ines's suitcase, 24 by 26: down on one corner, or up on its wheels. */
export function paintSuitcase(look: string) {
  return picture(26, 26, (brush) => {
    const isBroken = look === 'broken'
    shade(brush, 2, 22, 22, 4)
    if (isBroken) {
      // Every column a little lower than the last.
      const upright = picture(20, 20, caseBrush => luggage(caseBrush))
      for (let x = 0; x < 20; x++)
        brush.drawImage(upright, x, 0, 1, 20, 3 + x, 1 + Math.floor(x / 5), 1, 20)
      roundThing(brush, '#3A3458', 4, 19, 6, 6)
      return
    }
    const roll = look === 'rolled' ? 1 : 0
    brush.translate(roll, 0)
    box(brush, PLUM, 8, 0, 9, 2)
    box(brush, PLUM, 8, 0, 2, 5)
    box(brush, PLUM, 15, 0, 2, 5)
    brush.drawImage(picture(20, 20, caseBrush => luggage(caseBrush)), 3, 1)
    for (const wheel of [4, 16]) {
      roundThing(brush, YELLOW, wheel, 19, 6, 6)
      box(brush, PLUM, wheel + 2 + roll, 21, 2, 2)
    }
  })
}

/** Red, with a strap, and a sticker from everywhere it has been. */
function luggage(brush: Brush) {
  outlined(brush, PLUM, 6, 0, 8, 4)
  outlined(brush, CORAL, 0, 3, 20, 16)
  box(brush, '#FF9A86', 1, 4, 18, 1)
  box(brush, '#B23F3A', 1, 15, 18, 3)
  for (const strap of [4, 14])
    box(brush, '#8A3034', strap, 4, 2, 14)
  box(brush, '#FFE08A', 8, 7, 4, 3)
  box(brush, '#A9D6E8', 7, 11, 5, 3)
  box(brush, CREAM, 17, 9, 2, 3)
}

const CAPS = ['#4F8FCB', '#4F8FCB', CORAL, '', '#4F8FCB', CORAL, '#48B06E']

/** The lever frame, 50 by 32: seven of them, with a sock on number four, or a yellow cap and a lever that is pulled and let go. */
export function paintLevers(look: 'sock' | 'up' | 'pulled') {
  return picture(50, 34, (brush) => {
    shade(brush, 0, 30, 50, 4)
    for (const [index, cap] of CAPS.entries()) {
      const x = 3 + index * 6 + (index > 3 ? 2 : index === 3 ? 1 : 0)
      const isFour = index === 3
      const top = isFour ? look === 'pulled' ? 9 : 2 : 6
      box(brush, PLUM, x, top, 4, 24 - top)
      box(brush, '#C9CED8', x + 1, top + 1, 2, 22 - top)
      if (isFour && look === 'sock')
        sock(brush, x - 2, top - 2)
      else
        outlined(brush, isFour ? YELLOW : cap, x - 1, top - 1, 6, 7)
      if (isFour && look !== 'sock')
        box(brush, '#FFF3C4', x, top, 3, 2)
    }
    outlined(brush, '#33456E', 0, 21, 50, 11)
    box(brush, '#4F6FA8', 1, 22, 48, 1)
    for (let plate = 0; plate < 7; plate++)
      box(brush, plate === 3 ? '#FFE08A' : '#E7DCCB', 3 + plate * 6 + (plate > 3 ? 2 : plate === 3 ? 1 : 0), 25, 4, 4)
  })
}

/** Coral and cream, and hand knitted. */
function sock(brush: Brush, x: number, y: number) {
  outlined(brush, CREAM, x, y, 8, 13)
  for (const stripe of [2, 5, 8])
    box(brush, CORAL, x + 1, y + stripe, 6, 2)
  outlined(brush, CORAL, x + 5, y + 7, 6, 6)
  box(brush, CREAM, x + 5, y + 9, 2, 2)
}

/** The signal box with its front off, 88 by 78, its feet where its back wall is. The floor in front is on the ground. */
export function paintSignalBox() {
  return picture(92, 78, (brush) => {
    slates(brush)
    snowOnRoof(brush, 0, 2, 92, { deep: 26, lean: 9 })
    // The back wall: boards below, and windows all along so that somebody could see a train coming.
    box(brush, PLUM, 5, 28, 82, 50)
    box(brush, '#F6E7C8', 6, 28, 80, 50)
    box(brush, 'rgba(32, 18, 58, 0.2)', 6, 28, 80, 3)
    for (let board = 57; board < 78; board += 5)
      box(brush, '#E2CDA2', 6, board, 80, 1)
    for (let pane = 0; pane < 5; pane++) {
      const x = 9 + pane * 15
      box(brush, '#2B8C7E', x, 33, 14, 20)
      box(brush, '#6FA9C9', x + 1, 34, 12, 18)
      box(brush, '#A9D6E8', x + 1, 34, 6, 6)
      box(brush, '#2B8C7E', x + 1, 42, 12, 1)
    }
    box(brush, '#A2683A', 6, 54, 80, 2)
    // A kettle and a plant on the sill.
    outlined(brush, YELLOW, 12, 49, 8, 6)
    box(brush, PLUM, 14, 47, 4, 2)
    outlined(brush, CORAL, 74, 50, 6, 5)
    oval(brush, '#48B06E', 72, 44, 10, 7)
  })
}

function slates(brush: Brush) {
  for (let row = 0; row < 26; row++) {
    const inset = Math.max(0, 9 - Math.floor(row / 2.4))
    box(brush, PLUM, inset, row + 3, 92 - inset * 2, 1)
    box(brush, row % 5 === 4 ? '#1E6B62' : row === 0 ? '#48BDAA' : '#2B8C7E', inset + 1, row + 3, 90 - inset * 2, 1)
    if (row % 5 < 4) {
      for (let seam = inset + 3 + (Math.floor(row / 5) % 2) * 4; seam < 90 - inset; seam += 8)
        box(brush, '#1E6B62', seam, row + 3, 1, 1)
    }
  }
  box(brush, PLUM, 0, 28, 92, 2)
  box(brush, CREAM, 1, 26, 90, 3)
  // White wooden lace along the gutter, as they all have.
  for (let point = 2; point < 88; point += 6)
    box(brush, CREAM, point, 29, 4, 3)
}

/** The floor of the box and its two side walls, painted on the ground: 88 by 20. */
export function signalBoxFloor(brush: Brush, x: number, y: number) {
  shade(brush, x - 3, y + 14, 90, 7, 0.3)
  for (let board = 0; board < 16; board += 4) {
    box(brush, '#B98F5A', x, y + board, 82, 3)
    box(brush, '#8A6B4A', x, y + board + 3, 82, 1)
    box(brush, '#8A6B4A', x + 8 + Math.floor(scatter(board, 5, 361) * 60), y + board, 1, 3)
  }
  for (const side of [x, x + 76]) {
    box(brush, PLUM, side, y - 1, 6, 20)
    box(brush, '#F6E7C8', side + 1, y - 1, 4, 18)
    box(brush, '#E2CDA2', side + 1, y + 10, 4, 1)
  }
  box(brush, '#6E4530', x + 6, y + 15, 70, 4)
  box(brush, '#C99A5B', x + 6, y + 15, 70, 1)
}

/** Where somebody has sat every weekend: a folding chair, a flask, and a notebook left open on the seat. 30 by 26. */
export function paintSpotter() {
  return picture(32, 26, (brush) => {
    shade(brush, 0, 22, 32, 4)
    line(brush, PLUM, 3, 23, 14, 12, 2)
    line(brush, PLUM, 14, 23, 3, 12, 2)
    outlined(brush, '#2B9C8F', 1, 0, 16, 10)
    for (const stripe of [4, 9, 14])
      box(brush, CREAM, stripe, 1, 2, 8)
    outlined(brush, '#1E7470', 1, 11, 16, 4)
    outlined(brush, CREAM, 4, 9, 11, 5)
    box(brush, '#8E8598', 6, 11, 3, 1)
    box(brush, '#8E8598', 10, 11, 3, 1)
    outlined(brush, CORAL, 22, 12, 7, 13)
    outlined(brush, '#C9CED8', 23, 8, 5, 5)
  })
}

/** Milk for nobody: two churns, 20 by 22. */
export function paintChurns() {
  return picture(22, 24, (brush) => {
    shade(brush, 0, 20, 22, 4)
    for (const [x, y] of [[10, 0], [0, 3]] as const) {
      outlined(brush, '#98A1B3', x, y + 6, 12, 15)
      box(brush, '#C9CED8', x + 2, y + 7, 3, 13)
      box(brush, '#6B748A', x + 9, y + 7, 2, 13)
      outlined(brush, '#98A1B3', x + 2, y + 2, 8, 6)
      outlined(brush, '#C9CED8', x + 1, y, 10, 4)
    }
  })
}

function geraniums(brush: Brush) {
  oval(brush, PLUM, 0, 5, 25, 14)
  asEvergreen(() => {
    oval(brush, '#2F8A57', 1, 6, 23, 12)
    for (let leaf = 0; leaf < 14; leaf++)
      box(brush, leaf % 3 === 0 ? '#7FD48E' : '#48B06E', 3 + Math.floor(scatter(leaf, 371) * 17), 8 + Math.floor(scatter(leaf, 372) * 8), 3, 2)
  })
  for (const [x, y] of [[4, 5], [10, 3], [16, 5], [7, 9], [14, 9], [20, 9]] as const) {
    box(brush, '#B23F3A', x, y + 1, 4, 3)
    box(brush, CORAL, x, y, 3, 3)
    box(brush, '#FF9A86', x, y, 1, 1)
  }
}

/** Geraniums in half a barrel, with a sign of their own, or only the barrel and the sign. 24 by 28. */
export function paintGeraniums() {
  return picture(26, 30, (brush) => {
    shade(brush, 1, 26, 24, 4)
    outlined(brush, '#8A5A3C', 2, 15, 21, 13)
    box(brush, '#A2683A', 3, 16, 5, 11)
    for (const hoop of [18, 24])
      box(brush, '#33456E', 3, hoop, 19, 1)
    if (areGeraniumsOut())
      geraniums(brush)
    else
      bareEarth(brush, 2, 11, 21)
    box(brush, '#7A4A33', 12, 14, 2, 9)
    outlined(brush, CREAM, 8, 17, 10, 7)
    box(brush, PLUM, 12, 19, 2, 3)
  })
}

/** Buddleia, 34 by 46: long purple spikes out of a wall. */
export function paintBuddleia() {
  return picture(38, 48, (brush) => {
    shade(brush, 6, 44, 24, 4)
    const stems = [[17, 46, 5, 16], [18, 46, 13, 6], [19, 46, 23, 3], [20, 46, 31, 13], [18, 46, 2, 28], [20, 46, 33, 27]] as const
    for (const [fromX, fromY, toX, toY] of stems)
      line(brush, '#6B4A35', fromX, fromY, toX, toY, 1)
    for (const [index, [, , x, y]] of stems.entries()) {
      for (let leaf = 0; leaf < 3; leaf++) {
        const down = y + 9 + leaf * 6
        const across = Math.round(x + (19 - x) * ((down - y) / (46 - y)))
        box(brush, PLUM, across - 5, down, 11, 3)
        box(brush, '#48B06E', across - 4, down, 4, 2)
        box(brush, '#2F8A57', across + 1, down, 4, 2)
      }
      if (!areGeraniumsOut())
        line(brush, '#6B4A35', x, y + 3, x, y + 9)
      else
        spike(brush, x, y, index % 2 === 0 ? '#9A7BD0' : '#B08AE0')
    }
    if (areGeraniumsOut())
      butterfly(brush, 27, 6)
  })
}

function spike(brush: Brush, x: number, y: number, colour: string) {
  for (let row = 0; row < 11; row++) {
    const half = row < 3 ? 1 : row < 8 ? 2 : 1
    box(brush, PLUM, x - half - 1, y + row, half * 2 + 3, 1)
    box(brush, row % 3 === 0 ? '#D6BDF2' : colour, x - half, y + row, half * 2 + 1, 1)
  }
}

function butterfly(brush: Brush, x: number, y: number) {
  box(brush, YELLOW, x - 2, y, 2, 3)
  box(brush, YELLOW, x + 1, y, 2, 3)
  box(brush, PLUM, x, y, 1, 4)
}

/** Forty bricks on a pallet, less the ones that were needed. 26 by 22. */
export function paintBricks() {
  return picture(26, 24, (brush) => {
    shade(brush, 0, 20, 26, 4)
    outlined(brush, '#8A6B4A', 0, 18, 26, 4)
    for (let row = 0; row < 4; row++) {
      const wide = row === 3 ? 2 : 3
      for (let brick = 0; brick < wide; brick++) {
        const x = 1 + brick * 8 + (row % 2)
        outlined(brush, brick === row % 3 ? '#C46A50' : '#A5635A', x, 14 - row * 4, 8, 5)
        box(brush, '#DB8468', x + 1, 15 - row * 4, 6, 1)
      }
    }
  })
}
