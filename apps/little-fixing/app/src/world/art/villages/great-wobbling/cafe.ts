import type { Brush } from '../../paint'
import { FLOORS } from '../../kit/floors'
import { hangingLampLit } from '../../kit/lamps'
import { FEET, PAPERS } from '../../kit/papers'
import { roomPicture, roomShell } from '../../kit/rooms'
import { line, oval, roundThing } from '../../kit/shapes'
import { mat, rug, wayOut } from '../../kit/ways'
import { windowIn, windowInNight } from '../../kit/windows'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../../paint'
import { swung } from './tipping'

/** Inside The Spirit Level, 16 by 9. Everything is screwed down, hung up, or in Stan’s hand. */
const SHAPE = { across: 16, down: 9, tall: 64, front: 12 }
export const CAFE_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = CAFE_PICTURE

const WINDOW = { x: 206, y: -54, wide: 36, tall: 32 }
/** Where the lamps hang from. */
export const LAMPS = [{ x: 82, y: -6 }, { x: 188, y: -6 }]
/** The counter that everything along the back stands on. */
export const COUNTER = { x: 94, width: 100, y: 0, height: 18 }

export function paintCafe() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.whitePlanks, foot: FEET.brown, floor: FLOORS.boards })
    brush.translate(left, top)
    beams(brush)
    windowIn(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'hill', curtains: 'coral' })
    rug(brush, 92, 84, 72, 34, { tone: 'teal' })
    scuffs(brush)
    counter(brush)
    mat(brush, 124, 131, { tone: 'coral' })
    wayOut(brush, 126, 144, { door: 'teal' })
  })
}

function beams(brush: Brush) {
  outlined(brush, '#8A5A3C', 0, -64, 256, 7)
  box(brush, '#A2683A', 1, -63, 254, 1)
  for (const x of [0, 88, 196, 250]) {
    outlined(brush, '#A2683A', x, -58, 6, 58)
    box(brush, '#B87A52', x + 1, -57, 1, 56)
  }
}

/** Where the chairs have been going, for thirty years: over there, and back. */
function scuffs(brush: Brush) {
  for (const [x, y, wide] of [[26, 88, 40], [30, 92, 50], [180, 90, 46], [172, 94, 40], [70, 126, 60], [80, 129, 40]] as const) {
    box(brush, 'rgba(91, 52, 38, 0.28)', x, y, wide, 1)
    box(brush, 'rgba(255, 240, 214, 0.35)', x + 4, y + 1, wide - 12, 1)
  }
}

function counter(brush: Brush) {
  const { x, width: wide, y } = COUNTER
  shade(brush, x, y + 16, wide, 5, 0.26)
  outlined(brush, '#2B9C8F', x, y - 8, wide, 26)
  outlined(brush, '#E9B479', x - 2, y - 12, wide + 4, 9)
  box(brush, '#F3CD9B', x - 1, y - 11, wide + 2, 1)
  // A lip along the front of the top, because things have been known to leave.
  box(brush, '#A2683A', x - 1, y - 5, wide + 2, 1)
  for (let panel = 0; panel < 5; panel++) {
    box(brush, '#1E7470', x + 3 + panel * 19, y, 16, 15)
    box(brush, '#48BDAA', x + 4 + panel * 19, y + 1, 14, 12)
    box(brush, '#2B9C8F', x + 5 + panel * 19, y + 2, 13, 11)
  }
}

export function paintCafeLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    windowInNight(brush, WINDOW.x, WINDOW.y, { ...WINDOW, view: 'hill', curtains: 'coral' })
  })
}

/** On a cord from the beam, 18 by 34, and as near to straight as anything in the room. */
export function paintCafeLamp(by: string) {
  return swung(picture(18, 34, (brush) => {
    box(brush, PLUM, 8, 0, 1, 20)
    for (let row = 0; row < 9; row++) {
      box(brush, PLUM, 7 - row * 0.8, 19 + row, 4 + row * 1.6, 1)
      if (row > 0)
        box(brush, CORAL, 8 - row * 0.8, 19 + row, 2 + row * 1.6, 1)
    }
    outlined(brush, '#FFF3C4', 5, 27, 8, 6)
  }), Number(by) * 3)
}

export function paintCafeLampLit(by: string) {
  return swung(picture(18, 34, brush => hangingLampLit(brush, 1, 0, { drop: 20 })), Number(by) * 3)
}

/** Six hooks and a hat, 50 by 48: all the coats on the floor underneath, or all the coats on the hooks. `state/by`. */
export function paintCoatHooks(look: string) {
  const [state, by] = look.split('/')
  const isMended = state === 'mended'
  const coats = [['#4B6BE0', '#7F97F2'], [CORAL, '#F78E7C'], ['#2F8A57', '#48B06E'], [YELLOW, '#FFE08A']] as const
  return picture(58, 52, (brush) => {
    outlined(brush, '#8A5A3C', 2, 4, 50, 6)
    box(brush, '#A2683A', 3, 5, 48, 1)
    for (let hook = 0; hook < 4; hook++) {
      const x = 6 + hook * 12
      if (isMended) {
        outlined(brush, YELLOW, x + 1, 6, 4, 7)
        continue
      }
      for (const y of [6, 8])
        box(brush, PLUM, x + 2, y, 1, 1)
    }
    if (isMended) {
      coats.forEach(([colour, light], index) => brush.drawImage(coat(colour, light, Number(by)), 1 + index * 12 - Math.abs(Number(by)) * 2, 11))
      return
    }
    // They were on one hook. It was a good hook.
    shade(brush, 2, 47, 52, 4)
    coats.forEach(([colour, light], index) => {
      roundThing(brush, colour, 3 + index * 11, 34 + index % 2 * 4, 20, 13)
      box(brush, light, 7 + index * 11, 37 + index % 2 * 4, 8, 1)
    })
    outlined(brush, '#A2683A', 24, 29, 12, 5)
    outlined(brush, '#A2683A', 27, 25, 7, 5)
  })
}

function coat(colour: string, light: string, by: number) {
  return swung(picture(13, 32, (brush) => {
    outlined(brush, colour, 1, 1, 11, 30)
    outlined(brush, colour, 0, 4, 4, 17)
    outlined(brush, colour, 9, 4, 4, 17)
    box(brush, light, 3, 3, 1, 26)
    box(brush, PLUM, 6, 6, 1, 23)
    box(brush, CREAM, 7, 10, 1, 1)
    box(brush, CREAM, 7, 16, 1, 1)
  }), by * 2)
}

/** A copper urn, 28 by 34, with a cork in where its tap was, and a wooden spoon tied on to hold the cork. Or a tap. */
export function paintCocoaUrn(look: string) {
  return picture(30, 38, (brush) => {
    outlined(brush, '#7A4A33', 5, 30, 18, 6)
    roundThing(brush, '#C46A50', 2, 5, 24, 28)
    oval(brush, '#E08055', 5, 8, 9, 20)
    box(brush, '#FFC7A0', 7, 11, 2, 12)
    outlined(brush, '#C46A50', 6, 2, 16, 6)
    roundThing(brush, '#5B3426', 11, 0, 6, 4)
    outlined(brush, CREAM, 8, 13, 12, 7)
    box(brush, '#7A4A33', 10, 16, 8, 1)
    if (look === 'broken') {
      roundThing(brush, '#C99A5B', 11, 24, 7, 7)
      line(brush, PLUM, 1, 29, 26, 25, 3)
      line(brush, '#E3B878', 2, 29, 25, 26)
      return
    }
    outlined(brush, YELLOW, 12, 23, 5, 11)
    outlined(brush, YELLOW, 8, 22, 13, 4)
    if (look === 'pouring')
      box(brush, '#5B3426', 14, 33, 2, 4)
  })
}

/** Eleven cups on strings, over the counter, 34 by 34, and the two rows of them hang the same way. */
export function paintCups(by: string) {
  const colours = [CREAM, '#B9D3DC', CORAL, YELLOW, '#8FD6CC', '#F093B4']
  return swung(picture(36, 34, (brush) => {
    for (let cup = 0; cup < 11; cup++) {
      const isNear = cup > 5
      const x = (isNear ? cup - 6 : cup) * 6 + (isNear ? 3 : 0)
      const y = isNear ? 22 : 8
      box(brush, isNear ? '#8A7A6A' : '#A9A0B0', x + 2, 0, 1, y)
      outlined(brush, colours[cup % 6]!, x, y, 6, 6)
      box(brush, PLUM, x + 5, y + 2, 2, 2)
    }
  }), Number(by) * 3)
}

/** Good for two, 30 by 24: shut with a belt. Or with a latch, and then with the lid up and the cloth out. */
export function paintPicnicBox(look: string) {
  return picture(32, 30, (brush) => {
    if (look === 'been')
      outlined(brush, '#C99A5B', 2, 0, 27, 10)
    outlined(brush, '#C99A5B', 1, 9, 29, 17)
    for (let weave = 0; weave < 13; weave++) {
      box(brush, '#A2683A', 3 + weave * 2, 12 + weave % 2 * 3, 1, 3)
      box(brush, '#E3B878', 3 + weave * 2, 19 + weave % 2 * 3, 1, 2)
    }
    if (look === 'been') {
      outlined(brush, CORAL, 4, 6, 18, 8)
      for (const check of [6, 10, 14, 18])
        box(brush, CREAM, check, 7, 2, 6)
      return
    }
    outlined(brush, '#B87A52', 0, 6, 31, 6)
    outlined(brush, '#7A4A33', 11, 2, 9, 5)
    if (look === 'broken') {
      outlined(brush, '#5B3426', 13, 6, 5, 21)
      outlined(brush, '#C9CED8', 12, 13, 7, 6)
      return
    }
    outlined(brush, YELLOW, 12, 10, 7, 9)
    box(brush, '#8A661A', 14, 14, 3, 2)
  })
}

/** The view from the top, and then one of the two of them having seen it. 14 by 24. */
export function paintViewCard(hasPhotograph: boolean) {
  return picture(14, 25, (brush) => {
    outlined(brush, CREAM, 0, 0, 14, 11)
    box(brush, '#A7DBF4', 1, 1, 12, 4)
    box(brush, HILL, 1, 5, 12, 4)
    box(brush, '#4FA3C6', 8, 5, 5, 1)
    for (const [x, y] of [[4, 2], [3, 3], [3, 4], [7, 3], [7, 4], [4, 6], [6, 6]] as const)
      box(brush, 'rgba(122, 74, 51, 0.7)', x, y, 1, 1)
    if (!hasPhotograph)
      return
    outlined(brush, CREAM, 1, 12, 13, 13)
    box(brush, '#A7DBF4', 3, 14, 9, 7)
    oval(brush, '#F0B898', 2, 14, 7, 7)
    box(brush, '#5B3426', 10, 16, 2, 3)
  })
}
const HILL = '#8CC58C'

/** 34 by 30, with a chair at each side, which are free to go where they like. */
export function paintCafeTable(mugs: 'laid' | 'names') {
  return picture(36, 30, (brush) => {
    shade(brush, 1, 25, 32, 5)
    outlined(brush, '#5A5280', 14, 14, 7, 12)
    outlined(brush, '#5A5280', 9, 24, 17, 5)
    outlined(brush, CREAM, 0, 1, 34, 15)
    for (let check = 0; check < 8; check++) {
      for (let row = 0; row < 3; row++) {
        if ((check + row) % 2 === 0)
          box(brush, mugs === 'laid' ? '#F7B4A8' : '#A9D6E8', 1 + check * 4, 2 + row * 4, 4, 4)
      }
    }
    box(brush, '#D8C9AC', 1, 13, 32, 2)
    if (mugs === 'laid') {
      roundThing(brush, '#FFFFFF', 12, 4, 11, 7)
      oval(brush, '#F2B53A', 15, 5, 5, 4)
      return
    }
    for (const [x, colour] of [[3, TEAL], [24, CORAL]] as const) {
      outlined(brush, colour, x, 3, 7, 8)
      box(brush, '#5B3426', x + 1, 4, 5, 1)
    }
  })
}

/** 16 by 26, from behind. */
export function paintCafeChair() {
  return picture(16, 28, (brush) => {
    shade(brush, 1, 24, 14, 4)
    for (const leg of [1, 11])
      outlined(brush, '#7A4A33', leg, 12, 4, 14)
    outlined(brush, '#A2683A', 0, 10, 15, 7)
    outlined(brush, '#A2683A', 1, 0, 13, 9)
    box(brush, '#B87A52', 2, 1, 11, 1)
    box(brush, '#7A4A33', 6, 3, 3, 3)
  })
}

/** A saucer on a tall stool, 18 by 28. The marble is a thing of its own. */
export function paintMarbleStool(hasCertificate: boolean) {
  return picture(20, 32, (brush) => {
    shade(brush, 2, 28, 14, 4)
    for (const leg of [3, 11])
      outlined(brush, '#7A4A33', leg, 14, 4, 16)
    outlined(brush, '#C99A5B', 1, 10, 16, 6)
    roundThing(brush, '#FFFFFF', 0, 5, 18, 8)
    oval(brush, '#E2DCF0', 3, 7, 12, 4)
    if (hasCertificate) {
      outlined(brush, CREAM, 4, 17, 11, 8)
      box(brush, CORAL, 10, 21, 3, 3)
      box(brush, '#8E8598', 6, 19, 6, 1)
    }
  })
}

export function paintMarble() {
  return picture(5, 5, (brush) => {
    roundThing(brush, '#4B6BE0', 0, 0, 5, 5)
    box(brush, '#C7D2FA', 1, 1, 1, 1)
  })
}

/** A range with a hook over it, 24 by 46. */
export function paintCafeStove(glow: string) {
  return picture(24, 48, (brush) => {
    shade(brush, 0, 44, 22, 4)
    outlined(brush, '#3A3458', 14, 0, 6, 20)
    outlined(brush, '#5A5280', 0, 18, 23, 27)
    box(brush, '#7D74A8', 1, 19, 21, 2)
    outlined(brush, '#2F2848', 4, 27, 14, 11)
    box(brush, glow === '1' ? '#FFBE5B' : '#E8641C', 6, 32, 10, 5)
    box(brush, '#FFF3C4', glow === '1' ? 8 : 11, 34, 3, 3)
    outlined(brush, '#3A3458', 2, 43, 5, 4)
    outlined(brush, '#3A3458', 16, 43, 5, 4)
  })
}

/** 20 by 30 on its hook, or 20 by 14 sitting down. */
export function paintKettle(look: string) {
  const isHung = look !== 'sitting'
  const drop = isHung ? 16 : 0
  return swung(picture(20, 14 + drop, (brush) => {
    if (isHung)
      box(brush, '#C9CED8', 9, 0, 1, drop + 2)
    outlined(brush, '#5B3426', 5, drop, 9, 3)
    roundThing(brush, '#E9B13F', 2, drop + 3, 15, 11)
    box(brush, '#FFE08A', 5, drop + 5, 5, 1)
    outlined(brush, '#E9B13F', 15, drop + 5, 5, 4)
  }), isHung ? Number(look) * 2 : 0)
}

/** Turned to face the wall, by the window. Or the right way round, with a friend. */
export function paintStools(howMany: 1 | 2) {
  return picture(34, 20, (brush) => {
    for (let stool = 0; stool < howMany; stool++) {
      const x = stool * 17
      shade(brush, x + 1, 16, 13, 4)
      for (const leg of [1, 10])
        outlined(brush, '#7A4A33', x + leg, 7, 3, 11)
      roundThing(brush, stool ? TEAL : CORAL, x, 2, 14, 8)
    }
  })
}
