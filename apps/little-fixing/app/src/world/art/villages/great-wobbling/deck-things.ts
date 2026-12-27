import type { Brush } from '../../paint'
import { write, writeMiddle } from '../../kit/letters'
import { areGeraniumsOut } from '../../kit/months'
import { hangs, line, oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../../paint'
import { DECKS, LEVEL } from './layout'
import { leaned, swung } from './tipping'

/** What stands about on the three decks. Every one is a sprite with its feet on the bottom row. What slides, slides about; what hangs, hangs straight, which up here looks crooked. */

/** GREAT WOBBLING, hung from a bar, 46 by 46. `(RETIRED)`, on a new bit of wood, from the day after. */
export function paintWobblingName(isRetired: boolean) {
  return picture(48, 48, (brush) => {
    shade(brush, 2, 45, 42, 3)
    for (const post of [2, 39]) {
      outlined(brush, '#7A4A33', post, 6, 5, 42)
      box(brush, '#A2683A', post + 1, 7, 1, 38)
    }
    outlined(brush, '#7A4A33', 0, 4, 46, 4)
    for (const chain of [9, 36])
      box(brush, PLUM, chain, 8, 1, 4)
    outlined(brush, '#2B8C7E', 0, 11, 46, 20)
    box(brush, '#48BDAA', 1, 12, 44, 1)
    box(brush, CREAM, 2, 13, 42, 16)
    writeMiddle(brush, 'Great', 0, 15, 46, '#175A5C')
    writeMiddle(brush, 'Wobbling', 0, 22, 46, '#175A5C')
    if (isRetired) {
      outlined(brush, '#E9B479', 5, 32, 36, 10)
      writeMiddle(brush, 'Retired', 5, 34, 36, '#5B3426')
    }
  })
}

/** Leaning on the shed, 20 by 40. The edge of it is held on with string, or it is a good orange one. */
export function paintShovel(isMended: boolean) {
  return picture(22, 42, (brush) => {
    shade(brush, 1, 39, 18, 3)
    line(brush, PLUM, 13, 2, 9, 24, 4)
    line(brush, '#C99A5B', 14, 3, 10, 24, 2)
    outlined(brush, '#C99A5B', 9, 0, 10, 4)
    outlined(brush, '#4F8FCB', 1, 22, 17, 15)
    box(brush, '#7DB2E0', 2, 23, 15, 2)
    for (const rib of [6, 11])
      box(brush, '#33669B', rib, 25, 1, 10)
    if (isMended) {
      outlined(brush, '#E8641C', 0, 35, 19, 6)
      box(brush, '#FFA765', 1, 36, 17, 1)
      return
    }
    // A ruler, and it is a good job it is not needed for anything else.
    for (const [x, y, wide] of [[1, 36, 5], [7, 38, 5], [13, 36, 4]] as const)
      outlined(brush, '#98A1B3', x, y, wide, 4)
    line(brush, CREAM, 2, 34, 16, 39)
    line(brush, CREAM, 2, 39, 16, 34)
  })
}

/** A goat, 34 by 30, standing up straight in its own opinion. `look` is how far it leans, and whether it is chewing. */
export function paintGoat(look: string) {
  const [leans, frame] = look.split('/').map(Number) as [number, number]
  return leaned(picture(34, 32, (brush) => {
    shade(brush, 3, 28, 26, 4)
    for (const leg of [7, 11, 20, 24]) {
      outlined(brush, '#E8DDC8', leg, 18, 4, 12)
      box(brush, '#5B3426', leg + 1, 28, 2, 1)
    }
    roundThing(brush, '#FFFDF4', 4, 9, 25, 14)
    box(brush, '#E8DDC8', 8, 19, 18, 2)
    oval(brush, '#B87A52', 8, 10, 9, 7)
    outlined(brush, '#FFFDF4', 1, 8, 5, 4)
    // The head, which is mostly opinion.
    roundThing(brush, '#FFFDF4', 21, 3, 12, 11)
    line(brush, '#8A7A6A', 24, 4, 21, 0, 2)
    line(brush, '#8A7A6A', 28, 4, 27, 0, 2)
    box(brush, PLUM, 28, 7, 1, 2)
    box(brush, '#F093B4', 31, 10 + frame, 2, 1)
    line(brush, '#E8DDC8', 27, 14, 27, 17 + frame, 2)
    outlined(brush, '#B87A52', 20, 7, 4, 5)
    // A bell, for finding it by.
    outlined(brush, YELLOW, 22, 14, 5, 5)
  }), leans * 3)
}

/** BRIDGE, on a post, 20 by 34, and what somebody has added underneath. */
export function paintBridgeRule() {
  return picture(22, 34, (brush) => {
    shade(brush, 4, 31, 12, 3)
    outlined(brush, '#7A4A33', 8, 10, 5, 23)
    outlined(brush, YELLOW, 0, 2, 21, 15)
    box(brush, '#FFE08A', 1, 3, 19, 1)
    write(brush, '1', 4, 7, PLUM)
    // One person, and then in pencil, at the far end, another.
    box(brush, PLUM, 9, 5, 3, 3)
    box(brush, PLUM, 8, 9, 5, 5)
    box(brush, '#B98F3E', 15, 6, 2, 2)
    box(brush, '#B98F3E', 14, 9, 4, 4)
  })
}

/** The rail at the back of a bridge, 52 by 26: whole, or in three pieces with a sock round each join, or with proper joints. */
export function paintBridgeRail(look: string) {
  return picture(54, 28, (brush) => {
    for (const post of [0, 24, 48]) {
      outlined(brush, '#7A4A33', post, 4, 5, 23)
      box(brush, '#A2683A', post + 1, 5, 1, 21)
    }
    if (look === 'broken') {
      for (const [fromX, fromY, toX, toY] of [[1, 6, 16, 11], [18, 8, 34, 12], [36, 9, 51, 6]] as const) {
        line(brush, PLUM, fromX, fromY - 1, toX, toY - 1, 4)
        line(brush, '#C99A5B', fromX, fromY, toX, toY, 2)
      }
      for (const [x, colour, stripe] of [[13, CORAL, CREAM], [32, '#4B6BE0', YELLOW]] as const) {
        outlined(brush, colour, x, 7, 7, 8)
        box(brush, stripe, x + 1, 10, 5, 2)
        outlined(brush, colour, x + 2, 13, 4, 8)
      }
      return
    }
    for (const y of [5, 15]) {
      outlined(brush, '#C99A5B', 0, y, 53, 4)
      box(brush, '#E3B878', 1, y + 1, 51, 1)
    }
    if (look === 'mended') {
      for (const joint of [14, 33]) {
        outlined(brush, '#F0EAFA', joint, 3, 8, 8)
        box(brush, '#BFB6D8', joint + 1, 8, 6, 2)
      }
    }
  })
}

/** In front of you as you cross, 52 by 14: a rope, and two short posts to hold it. */
export function paintBridgeRope() {
  return picture(54, 16, (brush) => {
    for (const post of [0, 48])
      outlined(brush, '#7A4A33', post, 2, 5, 14)
    for (let x = 4; x < 50; x++) {
      const y = 4 + hangs((x - 4) / 46, 4)
      box(brush, PLUM, x, y + 2, 1, 1)
      box(brush, x % 4 < 2 ? '#F6E7C8' : '#C7A878', x, y, 1, 2)
    }
  })
}

/** Along the front of all three decks, no higher than your shins. It is more of a suggestion. */
export const KERB = { x: DECKS[0].left, width: DECKS[2].right - DECKS[0].left, height: 14 }
export function paintKerb() {
  return picture(KERB.width, KERB.height, (brush) => {
    for (const { left, right } of DECKS) {
      const posts = Math.round((right - left - 6) / 32)
      const apart = (right - left - 6) / posts
      for (let post = 0; post <= posts; post++) {
        const x = Math.round(left - KERB.x + post * apart)
        outlined(brush, '#7A4A33', x, 1, 5, 13)
        box(brush, CREAM, x + 1, 2, 3, 2)
        if (post === posts)
          continue
        for (let along = 5; along < apart; along++) {
          const y = 5 + hangs((along - 5) / (apart - 5), 3)
          box(brush, along % 4 < 2 ? '#F6E7C8' : '#C7A878', x + along, y, 1, 1)
          box(brush, PLUM, x + along, y + 1, 1, 1)
        }
      }
    }
  })
}

/** Along the front of the café: a real spirit level, 118 by 15, with the glass empty for the bubble. */
export function paintLevelSign() {
  const { width, height, glass } = LEVEL
  const left = (width - glass) / 2
  return picture(width, height, (brush) => {
    outlined(brush, YELLOW, 0, 0, width, height)
    box(brush, '#FFE08A', 1, 1, width - 2, 2)
    box(brush, '#C98622', 1, height - 3, width - 2, 2)
    writeMiddle(brush, 'Spirit', 1, 5, left - 2, PLUM)
    writeMiddle(brush, 'Level', left + glass + 1, 5, left - 2, PLUM)
    outlined(brush, '#8FE08A', left, 2, glass, height - 4)
    box(brush, '#C4F5B0', left + 1, 3, glass - 2, 3)
    for (const mark of [glass / 2 - 7, glass / 2 + 6])
      box(brush, PLUM, left + mark, 3, 1, height - 6)
  })
}

/** 11 by 7, and never where you are. */
export function paintBubble() {
  return picture(11, 7, (brush) => {
    roundThing(brush, '#EFFFE8', 0, 0, 11, 7)
    box(brush, '#FFFFFF', 3, 1, 4, 2)
  })
}

/** SOUP, on a board by the door, 20 by 36. The steam has been drawn at an angle. */
export function paintMenu() {
  return picture(22, 38, (brush) => {
    shade(brush, 1, 35, 18, 3)
    line(brush, PLUM, 4, 26, 1, 36, 2)
    line(brush, PLUM, 15, 26, 18, 36, 2)
    outlined(brush, '#A2683A', 0, 6, 20, 25)
    box(brush, '#3B4A48', 2, 8, 16, 21)
    writeMiddle(brush, 'Soup', 1, 10, 18, CREAM)
    outlined(brush, CORAL, 5, 22, 10, 6)
    for (const [x, y] of [[8, 20], [9, 18], [12, 20], [13, 18]] as const)
      box(brush, CREAM, x, y, 1, 2)
  })
}

/** A table for two, 34 by 28, with a cup and saucer on it. Three legs too short, with a book, a slice of toast and a bootlace under them, or four good feet. */
export function paintWobblyTable(isMended: boolean) {
  return picture(36, 30, (brush) => {
    shade(brush, 1, 25, 32, 5)
    for (const [index, leg] of [3, 27].entries()) {
      outlined(brush, '#8A5A3C', leg, 12, 5, isMended ? 14 : 12 + index)
      if (isMended)
        outlined(brush, TEAL, leg - 1, 24, 7, 5)
    }
    outlined(brush, '#D6995E', 0, 2, 34, 14)
    box(brush, '#E9B479', 1, 3, 32, 2)
    box(brush, '#A2683A', 1, 13, 32, 2)
    for (let check = 0; check < 6; check++)
      box(brush, check % 2 === 0 ? CORAL : CREAM, 11 + check * 2, 4 + check % 3, 2, 7)
    if (!isMended) {
      outlined(brush, '#4B6BE0', 1, 23, 9, 4)
      box(brush, CREAM, 2, 26, 7, 1)
      outlined(brush, '#E3B878', 25, 25, 9, 4)
    }
    roundThing(brush, '#FFFFFF', 21, 6, 10, 6)
    outlined(brush, '#B9D3DC', 23, 2, 6, 7)
    box(brush, '#7A4A33', 24, 3, 4, 1)
  })
}

/** The other table, 34 by 28, with a rim round it. */
export function paintPeaTable() {
  return picture(36, 30, (brush) => {
    shade(brush, 1, 25, 32, 5)
    for (const leg of [3, 27])
      outlined(brush, '#8A5A3C', leg, 12, 5, 16)
    outlined(brush, '#2B8C7E', 0, 0, 34, 17)
    outlined(brush, '#D6995E', 2, 2, 30, 11)
    box(brush, '#E9B479', 3, 3, 28, 1)
  })
}

/** One pea. Or the pea, on a saucer of its own. */
export function paintPea(isOnASaucer: boolean) {
  return picture(10, 7, (brush) => {
    if (isOnASaucer)
      roundThing(brush, '#FFFFFF', 0, 1, 10, 6)
    outlined(brush, '#7FD48E', 3, 1, 4, 4)
    box(brush, '#E8FFE0', 4, 2, 1, 1)
  })
}

/** On the front rail, 26 by 38: looking at its own feet, and tied up with a scarf. Or looking at whatever you like. */
export function paintTelescope(isMended: boolean) {
  return picture(30, 40, (brush) => {
    outlined(brush, '#5A5280', 10, 18, 6, 20)
    box(brush, '#7D74A8', 11, 19, 1, 18)
    outlined(brush, '#5A5280', 6, 35, 14, 5)
    if (isMended) {
      line(brush, PLUM, 3, 18, 24, 5, 8)
      line(brush, '#E9B13F', 4, 18, 23, 6, 6)
      line(brush, '#FFE08A', 5, 18, 23, 7, 2)
      outlined(brush, '#F0EAFA', 8, 13, 11, 9)
      box(brush, '#BFB6D8', 9, 19, 9, 2)
      outlined(brush, '#33456E', 1, 18, 6, 7)
      return
    }
    line(brush, PLUM, 5, 7, 21, 26, 8)
    line(brush, '#E9B13F', 6, 8, 21, 26, 6)
    line(brush, '#FFE08A', 9, 9, 23, 26, 2)
    outlined(brush, '#33456E', 3, 4, 8, 7)
    outlined(brush, CORAL, 8, 15, 12, 7)
    for (const stripe of [10, 14, 18])
      box(brush, CREAM, stripe, 16, 1, 5)
    outlined(brush, CORAL, 6, 20, 5, 13)
  })
}

/** On a pole at the windy end, 34 by 48. It is a real sock: up in the wind, half way, or hanging. */
export function paintWindsock(look: string) {
  const up = Number(look)
  return picture(36, 50, (brush) => {
    shade(brush, 2, 47, 10, 3)
    outlined(brush, '#D8C9AC', 4, 4, 5, 45)
    roundThing(brush, YELLOW, 3, 0, 7, 6)
    const stripes = [CORAL, CREAM, CORAL, CREAM, CORAL]
    stripes.forEach((colour, index) => {
      const [x, y] = [[10 + index, 7 + index * 5], [9 + index * 4, 7 + index * 3], [9 + index * 5, 6 + index % 2]][up]!
      outlined(brush, colour, x!, y!, 7, 9 - Math.floor(index / 2))
    })
    // The heel, and the toe.
    const [toeX, toeY] = [[15, 31], [28, 21], [32, 9]][up]!
    outlined(brush, '#F2B53A', toeX! - 1, toeY!, 5, 7)
  })
}

/** Geraniums, 20 by 24, at an angle. In the winter, a stick with a label. */
export function paintTippedTub() {
  return picture(24, 28, (brush) => {
    shade(brush, 2, 24, 18, 4)
    if (areGeraniumsOut()) {
      for (const [x, y, colour] of [[6, 3, CORAL], [12, 0, '#F78E7C'], [17, 3, CORAL], [10, 6, '#F78E7C']] as const) {
        line(brush, '#2F8A57', 9, 16, x + 2, y + 4, 2)
        roundThing(brush, colour, x, y, 7, 6)
      }
      roundThing(brush, '#48B06E', 3, 9, 15, 8)
    }
    else {
      line(brush, '#A2683A', 10, 16, 13, 5, 2)
      outlined(brush, CREAM, 6, 3, 14, 7)
      box(brush, '#C46A50', 8, 5, 9, 1)
      box(brush, '#C46A50', 8, 7, 6, 1)
    }
    outlined(brush, '#C46A50', 2, 14, 17, 12)
    box(brush, '#E08055', 1, 14, 18, 3)
    box(brush, '#9A4527', 3, 23, 15, 2)
  })
}

/** On a chain, 11 by 22, for every corner that has got one. `by` is how far off straight it is, which is to say how far off everything else is. */
export function paintLantern(by: string) {
  return swung(picture(11, 23, (brush) => {
    box(brush, PLUM, 5, 0, 1, 8)
    outlined(brush, '#5A5280', 3, 6, 5, 4)
    outlined(brush, '#5A5280', 1, 9, 9, 13)
    box(brush, '#FFE9A8', 3, 11, 5, 8)
    box(brush, '#FFF6D8', 3, 11, 2, 4)
    box(brush, '#5A5280', 5, 11, 1, 8)
  }), Number(by) * 2)
}

export function paintLanternLit(by: string) {
  return swung(picture(11, 23, (brush: Brush) => {
    box(brush, '#FFD98A', 3, 11, 5, 8)
    box(brush, '#FFF3C4', 3, 11, 2, 8)
  }), Number(by) * 2)
}
