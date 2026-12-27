import type { Brush } from '../../paint'
import { writeMiddle } from '../../kit/letters'
import { areGeraniumsOut } from '../../kit/months'
import { line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../../paint'
import { PADS } from './pond'

/** What stands about on both banks. Every one is a sprite with its feet on the bottom row. */

/** NETHER CREAK on two posts, 36 by 48, and what people have added in pencil until there is no need. */
export function paintCreakName(isRubbedOut: boolean) {
  return picture(36, 48, (brush) => {
    shade(brush, 2, 45, 32, 3)
    for (const post of [4, 27]) {
      outlined(brush, '#33456E', post, 0, 5, 47)
      box(brush, '#4F6FA8', post + 1, 1, 1, 44)
    }
    outlined(brush, '#2B8C7E', 0, 6, 36, 25)
    box(brush, '#48BDAA', 1, 7, 34, 1)
    box(brush, CREAM, 2, 9, 32, 19)
    writeMiddle(brush, 'Nether', 0, 11, 36, '#175A5C')
    writeMiddle(brush, 'Creak', 0, 19, 36, '#175A5C')
    if (isRubbedOut)
      return
    for (const [x, y, wide] of [[4, 26, 12], [20, 26, 10]] as const)
      box(brush, '#A9A0B0', x, y, wide, 1)
  })
}

/** A wooden duck on a stick, 26 by 34, with wings that go round. `turn` is which of four. */
export function paintWhirligig(turn: number) {
  return picture(26, 36, (brush) => {
    shade(brush, 7, 33, 12, 3)
    box(brush, PLUM, 11, 16, 4, 18)
    box(brush, '#A2683A', 12, 16, 2, 17)
    roundThing(brush, YELLOW, 5, 10, 15, 9)
    roundThing(brush, '#2F8A57', 14, 4, 9, 9)
    box(brush, PLUM, 19, 7, 1, 1)
    outlined(brush, '#E8641C', 21, 7, 5, 4)
    // One wing up while the other is down, and then both of them edge on.
    const [up, down] = [[9, 9], [6, 2], [2, 2], [6, 2]][turn]!
    outlined(brush, CREAM, 8, 13 - up!, 6, up!)
    outlined(brush, CORAL, 8, 14, 6, down!)
  })
}

/** Good, and upside down, 50 by 26: with the washing-up on it, or a note about a hedgehog. Then the right way up. */
export function paintRowingBoat(look: string) {
  return picture(50, 28, (brush) => {
    shade(brush, 1, 23, 48, 5)
    if (look === 'up') {
      for (let row = 0; row < 14; row++) {
        const inset = Math.round((row / 13) ** 2 * 8)
        box(brush, PLUM, inset, 10 + row, 50 - inset * 2, 1)
        box(brush, row < 3 ? CREAM : row % 5 === 4 ? '#1E7470' : '#2B9C8F', inset + 1, 10 + row, 48 - inset * 2, 1)
      }
      oval(brush, PLUM, 1, 6, 48, 10)
      oval(brush, '#8A5A3C', 3, 7, 44, 7)
      for (const seat of [14, 29])
        outlined(brush, '#C99A5B', seat, 6, 6, 8)
      line(brush, '#C99A5B', 8, 4, 40, 12, 2)
      return
    }
    for (let row = 0; row < 16; row++) {
      const inset = Math.round(((15 - row) / 15) ** 2 * 12)
      box(brush, PLUM, inset, 8 + row, 50 - inset * 2, 1)
      if (row > 0)
        box(brush, row > 13 ? CREAM : row % 5 === 4 ? '#1E7470' : '#2B9C8F', inset + 1, 8 + row, 48 - inset * 2, 1)
    }
    box(brush, '#48BDAA', 13, 9, 24, 1)
    if (look === 'winter') {
      outlined(brush, CREAM, 20, 13, 11, 8)
      for (const row of [15, 17])
        box(brush, '#6F677B', 22, row, 7, 1)
      box(brush, CORAL, 25, 12, 2, 2)
      return
    }
    // Two plates, a pan, and all the spoons.
    for (const [x, colour] of [[14, CREAM], [20, '#8FA3E8']] as const) {
      roundThing(brush, colour, x, 1, 9, 9)
      oval(brush, 'rgba(255, 255, 255, 0.6)', x + 2, 3, 5, 5)
    }
    outlined(brush, '#5A5280', 29, 4, 9, 5)
    box(brush, PLUM, 38, 5, 5, 2)
  })
}

export const FROGS_PICTURE = { x: 270, y: 270, width: 134, height: 32 }

/** Twelve frogs, or however many are up just now: a letter each, `1` for one that is and `0` for one that is only bubbles. `w` is one looking at the wheel. */
export function paintFrogs(look: string) {
  const { x, y, width, height } = FROGS_PICTURE
  return picture(width, height, (brush) => {
    brush.translate(-x, -y)
    PADS.forEach(([padX, padY], frog) => {
      const is = look[frog]
      if (is === '0') {
        box(brush, '#CDEDE0', padX + 13, padY + 2, 2, 1)
        box(brush, '#CDEDE0', padX + 15, padY - 1, 1, 1)
        return
      }
      oneFrog(brush, padX + 1, padY - 4, is === 'w' ? 'up' : frog % 3 === 0 ? 'left' : 'right', frog)
    })
  })
}

function oneFrog(brush: Brush, x: number, y: number, way: 'left' | 'right' | 'up', which: number) {
  const [face, light] = which % 4 === 1 ? ['#5B9A3F', '#B4E07F'] : ['#48B06E', '#7FD48E']
  roundThing(brush, face!, x, y + 2, 9, 6)
  box(brush, light!, x + 2, y + 3, 4, 1)
  for (const eye of [x + 1, x + 5]) {
    outlined(brush, light!, eye, y, 3, 4)
    if (way !== 'up')
      box(brush, PLUM, eye + 1, y + 1, 1, 1)
  }
  if (way !== 'up')
    box(brush, '#1F6B45', way === 'left' ? x + 2 : x + 4, y + 6, 3, 1)
}

/** She got out through a gate in 1998. 24 by 26, looking up or having a peck, and with a scarf on once there is a loom to make one. */
export function paintGoose(look: string) {
  const isDown = look.startsWith('pecking')
  return picture(28, 28, (brush) => {
    shade(brush, 3, 24, 20, 4)
    for (const leg of [9, 14])
      box(brush, '#E8641C', leg, 21, 2, 5)
    roundThing(brush, '#FFFFFF', 2, 11, 19, 12)
    box(brush, '#D3DBE8', 5, 18, 12, 3)
    box(brush, '#EDF2FB', 4, 13, 8, 2)
    outlined(brush, '#FFFFFF', 0, 11, 5, 5)
    if (isDown) {
      line(brush, PLUM, 17, 13, 22, 20, 5)
      line(brush, '#FFFFFF', 18, 14, 22, 20, 3)
      outlined(brush, '#E8641C', 22, 23, 4, 4)
      box(brush, PLUM, 24, 20, 1, 1)
    }
    else {
      outlined(brush, '#FFFFFF', 17, 2, 5, 14)
      outlined(brush, '#FFFFFF', 17, 0, 7, 7)
      box(brush, PLUM, 21, 2, 1, 1)
      outlined(brush, '#E8641C', 23, 3, 5, 3)
      box(brush, '#FFFFFF', 18, 9, 3, 6)
    }
    if (look.endsWith('scarf')) {
      outlined(brush, '#8E5BB0', isDown ? 15 : 16, isDown ? 12 : 10, 7, 4)
      outlined(brush, '#8E5BB0', 14, 14, 4, 10)
      box(brush, YELLOW, 15, 17, 2, 1)
      box(brush, YELLOW, 15, 21, 2, 1)
    }
  })
}

/** A gate with no fence, 26 by 28, and two notes on it. Later it is propped open with a brick with a ribbon on. */
export function paintGate(isPropped: boolean) {
  return picture(30, 30, (brush) => {
    shade(brush, 0, 26, 28, 4)
    for (const post of isPropped ? [0] : [0, 24])
      outlined(brush, '#7A4A33', post, 4, 5, 24)
    if (isPropped) {
      // Coming towards you, so all you see of it is short.
      outlined(brush, '#7A4A33', 25, 4, 5, 24)
      for (const bar of [9, 15, 21])
        line(brush, '#C99A5B', 5, bar - 1, 15, bar + 4, 2)
      outlined(brush, '#C99A5B', 14, 9, 4, 19)
      outlined(brush, '#C46A50', 17, 23, 9, 5)
      box(brush, '#F093B4', 21, 22, 2, 7)
      return
    }
    for (const bar of [8, 14, 20])
      outlined(brush, '#C99A5B', 4, bar, 21, 4)
    line(brush, '#A2683A', 5, 23, 23, 9, 2)
    for (const [x, y, colour] of [[6, 7, CREAM], [15, 13, '#FFE08A']] as const) {
      outlined(brush, colour, x, y, 9, 9)
      for (const row of [3, 5])
        box(brush, '#6F677B', x + 2, y + row, 5, 1)
    }
  })
}

/** BRIDGE, and what has been added to it: 22 by 26. */
export function paintBridgeNotice() {
  return picture(26, 28, (brush) => {
    shade(brush, 5, 25, 16, 3)
    outlined(brush, '#7A4A33', 11, 8, 4, 19)
    outlined(brush, CREAM, 0, 0, 26, 14)
    writeMiddle(brush, 'Bridge', 0, 3, 26, '#33456E')
    box(brush, '#A9A0B0', 5, 11, 16, 1)
  })
}

/** Half a flour barrel, 20 by 22: geraniums, as white as if somebody had dusted them, or sticks. */
export function paintFlourTub() {
  const isOut = areGeraniumsOut()
  return picture(20, 24, (brush) => {
    shade(brush, 1, 20, 18, 4)
    for (let plant = 0; plant < 5; plant++) {
      const x = 2 + plant * 3
      if (!isOut) {
        box(brush, '#7A5A43', x + 1, 5 + plant % 2, 1, 7)
        continue
      }
      box(brush, '#2F8A57', x, 6, 4, 6)
      box(brush, plant % 2 === 0 ? '#FFFDF4' : '#F7B9CC', x, 2 + plant % 2 * 2, 4, 4)
      box(brush, CORAL, x + 1, 3 + plant % 2 * 2, 1, 1)
    }
    outlined(brush, '#A2683A', 0, 10, 20, 13)
    for (const stave of [5, 10, 15])
      box(brush, '#8A5A3C', stave, 11, 1, 11)
    box(brush, '#98A1B3', 1, 13, 18, 2)
    box(brush, 'rgba(255, 253, 244, 0.7)', 2, 18, 12, 2)
  })
}

/** As wide as a door, and it has leaned there for years: 34 by 32. */
export function paintMillstone() {
  return picture(36, 34, (brush) => {
    shade(brush, 1, 30, 34, 4)
    roundThing(brush, '#978DA0', 2, 0, 33, 33)
    roundThing(brush, '#C4BBC7', 0, 0, 33, 33)
    for (let groove = 0; groove < 8; groove++) {
      const angle = groove / 8 * Math.PI * 2
      line(brush, '#978DA0', 16 + Math.cos(angle) * 6, 16 + Math.sin(angle) * 6, 16 + Math.cos(angle) * 14, 16 + Math.sin(angle) * 14)
    }
    roundThing(brush, '#5A5280', 12, 12, 9, 9)
    // Daisies, which took their time.
    for (const [x, y] of [[2, 28], [28, 29], [33, 27]] as const) {
      box(brush, '#48B06E', x, y, 1, 5)
      box(brush, '#FFFFFF', x - 1, y - 1, 3, 2)
    }
  })
}

const SLICES = [CORAL, CREAM, TEAL, CREAM, YELLOW, CREAM, '#8E5BB0', CREAM]
export const ROUNDABOUT_TURNS = 6
/** 54 by 40, and which of six it is on: from one slice to the one after next, so it never jumps. */
export function paintRoundabout(turn: number) {
  const [wide, tall, middle, down] = [54, 28, 27, 26]
  const turned = turn / ROUNDABOUT_TURNS * Math.PI / 2
  return picture(wide, 46, (brush) => {
    shade(brush, 0, down + 8, wide, 11, 0.3)
    oval(brush, PLUM, 0, down - tall / 2 + 4, wide, tall)
    oval(brush, '#5A5280', 1, down - tall / 2 + 3, wide - 2, tall)
    oval(brush, PLUM, 0, down - tall / 2, wide, tall)
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        const [across, below] = [(x - middle + 0.5) / (wide / 2 - 1), (y - tall / 2 + 0.5) / (tall / 2 - 1)]
        if (across ** 2 + below ** 2 > 1)
          continue
        const slice = Math.floor(((Math.atan2(below, across) - turned) / (Math.PI * 2) + 2) * SLICES.length) % SLICES.length
        box(brush, SLICES[slice]!, x, down - tall / 2 + y, 1, 1)
      }
    }
    // Four rails to hang on to, and they go round with it. The far ones first.
    const rails = [0, 1, 2, 3].map(rail => rail * Math.PI / 2 + turned + 0.4).sort((one, other) => Math.sin(one) - Math.sin(other))
    for (const angle of rails) {
      const [x, y] = [Math.round(middle + Math.cos(angle) * 20), Math.round(down + Math.sin(angle) * 10)]
      line(brush, PLUM, x - 1, y - 14, middle - 1, down - 16, 4)
      line(brush, '#C9CED8', x, y - 13, middle, down - 15, 2)
      box(brush, PLUM, x - 1, y - 14, 4, 15)
      box(brush, '#C9CED8', x, y - 13, 2, 13)
    }
    roundThing(brush, '#E9B13F', middle - 4, down - 20, 9, 9)
  })
}

/** On the front of the ferry house, 20 by 24: `open`, `half` or `shut` over the window, and the dog that holds it, when it can. */
export function paintShutter(look: string) {
  return picture(34, 28, (brush) => {
    const isHeld = look === 'mended'
    const wide = look === 'shut' ? 16 : look === 'half' ? 7 : 9
    const x = look === 'shut' || look === 'half' ? 13 : 3
    outlined(brush, '#2B9C8F', x, 0, wide, 20)
    for (let slat = 3; slat < 17; slat += 3)
      box(brush, '#1E7470', x + 2, slat, wide - 4, 1)
    box(brush, '#48BDAA', x + 1, 1, wide - 2, 1)
    // A small iron dog. Without his back half he can only watch.
    const dog = isHeld ? 2 : 4
    outlined(brush, isHeld ? '#E8641C' : '#5A5280', dog, 21, isHeld ? 10 : 5, 5)
    outlined(brush, '#5A5280', dog + (isHeld ? 7 : 2), 18, 5, 5)
    if (isHeld)
      box(brush, '#FFA765', dog + 1, 22, 5, 1)
  })
}
