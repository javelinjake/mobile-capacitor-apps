import type { Brush } from '../../paint'
import { flowers } from '../../kit/nature'
import { line, oval, roundThing, sprinkle } from '../../kit/shapes'
import { snowAlong } from '../../kit/snow'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../../paint'
import { CABLE } from './ground'
import { FAR_LIGHT, HIGH, ROCK, TOP_DOCK, TOP_PICTURE } from './layout'
import { highSky, hollowOfSnow, lowCloud, peak } from './mountain'

/** The top: flat, and all of it rock. Behind it there is everything else. */

const { left: BEFORE, top: ABOVE, width: WIDE, height: TALL } = TOP_PICTURE
const LEFT = -BEFORE
const TOP = -ABOVE
const END = WIDE - BEFORE
const BOTTOM = TALL - ABOVE

export function paintSummit() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(BEFORE, ABOVE)
    theRestOfIt(brush, LEFT, TOP, WIDE)
    downBelow(brush)
    rock(brush)
    hut(brush)
  })
}

/** Hills behind hills, and then the sea, and a lighthouse. It is as wide as you like, for the last scene. */
export function theRestOfIt(brush: Brush, left: number, top: number, width: number) {
  highSky(brush, left, top, width, 140)
  for (const [x, y, wide] of [[-50, -104, 70], [-20, -112, 40], [150, -84, 60], [390, -100, 84], [420, -109, 44]] as const) {
    oval(brush, '#DCEFF8', x, y, wide, 11)
    oval(brush, '#FFFFFF', x + 1, y - 1, wide - 5, 9)
  }
  // Two that are higher, and too far off to be rude about it.
  const pale = { light: '#DCE9F2', main: '#C3D6E4', shade: '#A9C2D6', dark: '#9AB5CC' }
  peak(brush, { x: 20, top: -66, half: 110 }, 24, 0.5, pale)
  peak(brush, { x: 122, top: -44, half: 90 }, 24, 0.5, pale)
  sea(brush, left, width)
  for (const [base, colour, light, rough, salt] of [[14, '#A9CDD0', '#BFDCDC', 5, 1], [28, '#8FBFB4', '#A8D0C2', 8, 2], [46, '#7EBB86', '#9BCB88', 10, 3], [66, '#4B8B66', '#5B9A78', 9, 4]] as const) {
    for (let x = left; x < left + width; x++) {
      // The nearer they are the more they go up and down, and they dip in the middle so that you can see the sea.
      const dip = 13 * Math.exp(-(((x - FAR_LIGHT.x) / 74) ** 2)) * (salt < 3 ? 1 : 0.6)
      const y = Math.round(base - 6 + Math.sin(x / (30 + salt * 9) + salt * 2) * rough + Math.sin(x / 13 + salt) * 2 + dip)
      box(brush, colour, x, y, 1, 100 - y)
      box(brush, light, x, y, 1, 2)
      if (salt > 2 && scatter(Math.floor(x / 4), salt, 887) < 0.45)
        box(brush, '#34735F', x, y - 1 - Math.floor(scatter(x, salt, 889) * 3), 1, 4)
    }
  }
}

function sea(brush: Brush, left: number, width: number) {
  box(brush, '#E8F6F6', left, -5, width, 1)
  box(brush, '#6DB7D2', left, -4, width, 8)
  box(brush, '#4FA3C6', left, 4, width, 40)
  sprinkle(left, -2, width, 26, { every: 10, chance: 0.6, salt: 891 }, (x, y, roll) => box(brush, roll < 0.5 ? '#7CC3DC' : '#BFE4EE', x, Math.max(-3, y), 2 + Math.floor(roll * 5), 1))
  farLight(brush, FAR_LIGHT.x, FAR_LIGHT.y)
}

/** Four pixels wide, and you would know it anywhere. */
function farLight(brush: Brush, x: number, y: number) {
  oval(brush, '#5B8F7E', x - 9, y - 1, 21, 6)
  box(brush, '#FFFDF4', x, y - 11, 4, 11)
  box(brush, CORAL, x, y - 8, 4, 2)
  box(brush, CORAL, x, y - 4, 4, 2)
  box(brush, '#33456E', x, y - 14, 4, 3)
  box(brush, CORAL, x, y - 15, 4, 1)
}

/** The way you came: three decks and a red roof, and a good deal of cloud. */
function downBelow(brush: Brush) {
  const deep = ROCK.front - 10
  const bands = ['#5B9A78', '#7EBB86', '#86BF93', '#8CC58C', '#9BCB88']
  const tall = (BOTTOM - deep) / bands.length
  bands.forEach((colour, band) => box(brush, colour, LEFT, Math.round(deep + band * tall), WIDE, Math.ceil(tall) + 1))
  sprinkle(LEFT, deep, WIDE, BOTTOM - deep, { every: 13, chance: 0.7, salt: 893 }, (x, y, roll) => {
    box(brush, '#34735F', x, y, 3, 3)
    box(brush, '#2A6154', x, y + 2, 3, 1)
    if (roll > 0.6)
      box(brush, '#34735F', x + 3, y + 1, 3, 3)
  })
  farVillage(brush, 176, 270)
  lowCloud(brush, 20, 262, true)
  lowCloud(brush, 300, 272, false)
  lowCloud(brush, 410, 254, true)
}

/** Great Wobbling, as a bird has it. */
export function farVillage(brush: Brush, x: number, y: number) {
  oval(brush, HIGH.rockShade, x - 10, y - 10, 92, 26)
  for (const [deck, wide] of [[0, 20], [26, 20], [52, 16]] as const) {
    for (const leg of [2, wide - 4])
      box(brush, '#7A4A33', x + deck + leg, y + 8, 2, 14)
    outlined(brush, HIGH.deck, x + deck, y, wide, 10)
  }
  for (const gap of [20, 46])
    box(brush, '#A2683A', x + gap, y + 4, 6, 2)
  box(brush, '#F6E7C8', x + 29, y - 6, 14, 6)
  box(brush, '#C4603C', x + 28, y - 11, 16, 5)
  box(brush, '#2F8A57', x + 2, y - 4, 13, 5)
  box(brush, CORAL, x + 57, y - 6, 6, 6)
}

/** Where you can walk, which is most of it. */
function rock(brush: Brush) {
  const edge = (x: number, y: number, salt: number) => Math.round(y + Math.sin(x / 23 + salt) * 3 + scatter(Math.floor(x / 5), salt, 895) * 4)
  for (let x = LEFT; x < END; x++) {
    const [back, front] = [edge(x, ROCK.back - 8, 1), edge(x, ROCK.front, 2)]
    box(brush, HIGH.rockLight, x, back, 1, front - back)
    box(brush, PLUM, x, back - 1, 1, 1)
    // The drop, which is lit from the left like everything else.
    const slab = ((x + Math.sin(x / 9) * 5) % 26 + 26) % 26
    const foot = front + 20 + Math.floor(scatter(Math.floor(x / 6), 3, 895) * 16)
    box(brush, slab < 8 ? HIGH.rock : slab < 18 ? HIGH.rockShade : HIGH.rockDark, x, front, 1, foot - front)
    box(brush, PLUM, x, front, 1, 1)
    box(brush, PLUM, x, foot, 1, 1)
    box(brush, '#E2DCEB', x, front - 2, 1, 2)
  }
  slabs(brush)
  for (const [x, y, wide, tall] of [[108, 170, 54, 18], [396, 186, 60, 20], [-70, 120, 60, 26], [430, 110, 50, 20], [214, 206, 44, 11]] as const)
    hollowOfSnow(brush, x, y, wide, tall, x)
  // What grows here has thought about it.
  sprinkle(LEFT, ROCK.back + 14, WIDE, ROCK.front - ROCK.back - 24, { every: 22, chance: 0.42, salt: 897 }, (x, y, roll) => {
    oval(brush, '#5FA952', x, y, 7 + Math.floor(roll * 6), 4)
    oval(brush, '#93D67D', x, y - 1, 5 + Math.floor(roll * 5), 3)
    if (roll > 0.55)
      box(brush, roll > 0.75 ? '#F093B4' : '#FFFFFF', x + 3, y - 2, 2, 2)
  })
  flowers(brush, 250, 150, 130, 60)
}

/** Flat, near enough, and worn by everybody who ever got off up here and walked about saying “Well.” */
function slabs(brush: Brush) {
  brush.save()
  brush.beginPath()
  brush.rect(LEFT, ROCK.back + 2, WIDE, ROCK.front - ROCK.back - 6)
  brush.clip()
  box(brush, '#C6BFCF', LEFT, ROCK.back, WIDE, ROCK.front - ROCK.back)
  sprinkle(LEFT, ROCK.back, WIDE, ROCK.front - ROCK.back, { every: 34, chance: 0.8, salt: 899 }, (x, y, roll) => {
    const [wide, tall] = [34 + Math.floor(roll * 40), 10 + Math.floor(roll * 14)]
    oval(brush, roll < 0.45 ? '#CEC8D6' : roll < 0.8 ? '#BEB6C8' : '#D3CDDA', x - 10, y, wide, tall)
  })
  // The cracks between them go where they like.
  sprinkle(LEFT, ROCK.back, WIDE, ROCK.front - ROCK.back, { every: 48, chance: 0.9, salt: 903 }, (x, y, roll) => {
    let [atX, atY] = [x, y]
    for (let bend = 0; bend < 4; bend++) {
      const [toX, toY] = [atX + 9 + Math.floor(scatter(x, bend, 905) * 12), atY + Math.floor((scatter(y, bend, 907) - (roll > 0.5 ? 0.3 : 0.7)) * 14)]
      line(brush, '#9A91AA', atX, atY, toX, toY)
      line(brush, '#DAD4E1', atX, atY + 1, toX, toY + 1)
      ;[atX, atY] = [toX, toY]
    }
  })
  sprinkle(LEFT, ROCK.back, WIDE, ROCK.front - ROCK.back, { every: 16, chance: 0.7, salt: 901 }, (x, y, roll) => {
    if (roll < 0.4) {
      line(brush, '#A79FB4', x, y, x + 5 + roll * 14, y + 4)
      return
    }
    box(brush, '#A79FB4', x, y, 3, 2)
    box(brush, '#DAD4E1', x, y - 1, 2, 1)
  })
  brush.restore()
}

/** The other end of the cable. The car goes in at the front, and so do you. */
const HUT = { x: 28, width: 72, height: 58 }
function hut(brush: Brush) {
  const { x, width, height } = HUT
  const { feet } = TOP_DOCK
  // The cable, off over the edge.
  const drop = CABLE.from.y - CABLE.to.y
  for (const side of [0, 5])
    line(brush, side ? '#6B748A' : '#4A4358', x + 4, feet - 44 + side, LEFT, feet - 44 + side + Math.round(drop / 8))
  shade(brush, x - 4, feet - 3, width + 12, 7, 0.3)
  box(brush, PLUM, x, feet - height, width, height)
  for (let board = 0; board < width - 2; board += 7) {
    box(brush, board % 14 === 0 ? '#A2683A' : '#96603A', x + 1 + board, feet - height, Math.min(6, width - 2 - board), height - 1)
    box(brush, '#7A4A33', x + 7 + board, feet - height, 1, height - 1)
  }
  outlined(brush, '#3E2A3A', x + 9, feet - 48, width - 18, 48)
  box(brush, '#5B3426', x + 10, feet - 47, width - 20, 5)
  outlined(brush, '#5A5280', x + 12, feet - 8, width - 24, 8)
  for (let stripe = x + 14; stripe < x + width - 18; stripe += 10)
    box(brush, YELLOW, stripe, feet - 4, 5, 2)
  roundThing(brush, '#98A1B3', TOP_DOCK.x - 8, feet - 46, 16, 8)
  for (let row = 0; row < 20; row++) {
    const inset = Math.max(0, 13 - row)
    box(brush, PLUM, x - 6 + inset, feet - height - 16 + row, width + 12 - inset * 2, 1)
    if (row > 0 && row < 19)
      box(brush, row % 5 === 0 ? '#9A4527' : row < 6 ? '#DB8468' : '#C4603C', x - 5 + inset, feet - height - 16 + row, width + 10 - inset * 2, 1)
  }
  snowAlong(brush, x + 8, feet - height - 15, width - 16, 7)
  outlined(brush, CREAM, x + 22, feet - height + 3, 28, 8)
  for (let word = 0; word < 4; word++)
    box(brush, '#7A4A33', x + 26 + word * 5, feet - height + 6, 3, 2)
}

export function paintSummitLit() {
  return picture(WIDE, TALL, (brush) => {
    brush.translate(BEFORE, ABOVE)
    box(brush, '#FFD98A', HUT.x + 10, TOP_DOCK.feet - 42, HUT.width - 20, 5)
    // The café, a long way down, with its lamps on.
    for (const pane of [208, 214])
      box(brush, '#FFE08A', pane, 266, 2, 2)
  })
}

/** The lamp of the lighthouse as it comes round, 15 by 7: on it, and to each side of it. */
export function paintFarBeam(frame: string) {
  return picture(37, 5, (brush) => {
    const at = Number(frame)
    if (at === 0) {
      oval(brush, 'rgba(255, 240, 180, 0.6)', 14, 0, 9, 5)
      box(brush, '#FFFFFF', 17, 1, 4, 3)
      return
    }
    box(brush, '#FFE9A8', 17, 1, 4, 3)
    const from = at === 1 ? 21 : 0
    for (let along = 0; along < 16; along++)
      box(brush, `rgba(255, 240, 180, ${at === 1 ? 0.8 - along * 0.045 : 0.1 + along * 0.045})`, from + along, 1, 1, 3)
  })
}

/** TOP, on a post, 18 by 34, with an arrow that somebody has thought better of. */
export function paintTopSign() {
  return picture(20, 36, (brush) => {
    shade(brush, 4, 33, 12, 3)
    outlined(brush, '#7A4A33', 7, 18, 5, 17)
    outlined(brush, '#4F6FD0', 0, 0, 19, 20)
    box(brush, '#7F97F2', 1, 1, 17, 1)
    for (const [x, rows] of [[3, ['###', '.#.', '.#.', '.#.']], [8, ['###', '#.#', '#.#', '###']], [13, ['###', '#.#', '###', '#..']]] as const)
      rows.forEach((row, down) => [...row].forEach((dot, along) => dot === '#' && box(brush, CREAM, x + along, 3 + down, 1, 1)))
    line(brush, CREAM, 9, 10, 9, 16)
    line(brush, CREAM, 7, 12, 9, 10)
    line(brush, CREAM, 11, 12, 9, 10)
    line(brush, CORAL, 5, 10, 14, 17, 2)
  })
}

/** The way through to the ski lift, 36 by 40: three arms and no idea, with a stool to climb over by. Or going round, one person at a time. */
export function paintLiftGate(look: string) {
  const [state, turn] = look.split('/')
  return picture(38, 42, (brush) => {
    shade(brush, 1, 38, 34, 4)
    for (const post of [0, 29]) {
      outlined(brush, '#33456E', post, 6, 7, 34)
      box(brush, '#4F6FA8', post + 1, 7, 1, 31)
      outlined(brush, YELLOW, post - 1 + (post ? 1 : 1), 3, 7, 5)
    }
    outlined(brush, '#98A1B3', 7, 10, 23, 5)
    outlined(brush, '#5A5280', 14, 8, 9, 30)
    if (state === 'broken') {
      line(brush, PLUM, 8, 30, 28, 20, 4)
      line(brush, '#C9CED8', 8, 31, 28, 21, 2)
      outlined(brush, '#98A1B3', 12, 15, 12, 9)
      for (const tooth of [13, 19])
        box(brush, PLUM, tooth, 17, 3, 2)
      outlined(brush, CORAL, 24, 28, 11, 4)
      for (const leg of [25, 31])
        outlined(brush, '#7A4A33', leg, 31, 3, 9)
      return
    }
    const out = [10, 8, 6, 8][Number(turn)]!
    line(brush, PLUM, 18 - out, 26, 18 + out, 26, 5)
    line(brush, '#C9CED8', 18 - out, 27, 18 + out, 27, 3)
    roundThing(brush, '#F0EAFA', 11, 14, 11, 11)
    roundThing(brush, YELLOW, 20, 17, 7, 7)
    box(brush, '#5A5280', 15, 18, 3, 3)
    // A dab of paint on it, which is how you can tell the way it is going.
    const [across, down] = ([[15, 15], [19, 18], [16, 22], [12, 19]] as const)[Number(turn)]!
    box(brush, CORAL, across, down, 2, 2)
  })
}

/** Chairs on a wheel, 66 by 76, one of twelve ways round. They go off to look at the view and come back. */
export const LIFT_TURNS = 12
export function paintSkiLift(turn: string) {
  const chairs = [0, 1, 2].map(chair => (Number(turn) / LIFT_TURNS + chair) * Math.PI * 2 / 3)
  return picture(68, 78, (brush) => {
    shade(brush, 20, 73, 28, 5)
    const chair = (angle: number) => {
      const [x, y] = [Math.round(33 + Math.cos(angle) * 25), Math.round(12 + Math.sin(angle) * 6)]
      box(brush, PLUM, x, y, 1, 24)
      outlined(brush, CORAL, x - 6, y + 24, 13, 8)
      box(brush, '#F78E7C', x - 5, y + 25, 11, 1)
      outlined(brush, '#7E2B30', x - 6, y + 31, 13, 4)
    }
    chairs.filter(angle => Math.sin(angle) < 0).forEach(chair)
    outlined(brush, '#6B748A', 30, 10, 8, 65)
    box(brush, '#98A1B3', 31, 11, 2, 62)
    outlined(brush, '#5A5280', 24, 70, 20, 7)
    roundThing(brush, '#5A5280', 7, 5, 54, 15)
    roundThing(brush, '#C9CED8', 11, 7, 46, 9)
    roundThing(brush, YELLOW, 30, 8, 8, 6)
    chairs.filter(angle => Math.sin(angle) >= 0).forEach(chair)
  })
}

/** Something to put your elbows on while you look, 84 by 18, with a brass plate that says what is what. */
export function paintViewRail() {
  return picture(86, 20, (brush) => {
    for (const post of [0, 26, 52, 79])
      outlined(brush, '#7A4A33', post, 3, 5, 17)
    outlined(brush, '#C99A5B', 0, 3, 84, 5)
    box(brush, '#E3B878', 1, 4, 82, 1)
    outlined(brush, '#E9B13F', 34, 0, 16, 7)
    line(brush, '#8A661A', 37, 4, 46, 3)
  })
}

/** For two, facing away from you and at everything, 48 by 26. There is a plate on it. After that there are crumbs. */
export function paintViewSeat(hasCrumbs: boolean) {
  return picture(50, 28, (brush) => {
    shade(brush, 1, 23, 46, 5)
    for (const leg of [3, 40])
      outlined(brush, '#5A5280', leg, 12, 5, 14)
    outlined(brush, '#A2683A', 0, 9, 48, 7)
    for (const y of [0, 6]) {
      outlined(brush, '#C99A5B', 0, y, 48, 6)
      box(brush, '#E3B878', 1, y + 1, 46, 1)
    }
    outlined(brush, '#E9B13F', 19, 2, 10, 6)
    if (hasCrumbs) {
      for (const [x, y] of [[4, 13], [8, 14], [11, 13], [36, 13], [41, 14], [44, 13]] as const)
        box(brush, '#FFE9C4', x, y, 1, 1)
    }
  })
}

/** Everybody who gets up here puts one on, 26 by 30. In the winter somebody puts a hat on. */
export function paintCairn(hasHat: boolean) {
  return picture(28, 36, (brush) => {
    shade(brush, 1, 32, 26, 4)
    for (const [x, y, wide, tall, colour] of [[1, 23, 14, 11, '#A79FB4'], [12, 24, 15, 10, '#B9B2C5'], [5, 16, 17, 10, '#C6BFCF'], [8, 11, 13, 8, '#A79FB4'], [10, 6, 9, 7, '#E3B878']] as const) {
      roundThing(brush, colour, x, y, wide, tall)
      box(brush, 'rgba(255, 255, 255, 0.4)', x + 3, y + 2, Math.round(wide / 2) - 2, 1)
    }
    // The scone has a currant in it.
    box(brush, '#5B3426', 13, 9, 1, 1)
    box(brush, '#5B3426', 16, 8, 1, 1)
    if (hasHat) {
      outlined(brush, CORAL, 9, 2, 11, 7)
      box(brush, CREAM, 10, 6, 9, 2)
      roundThing(brush, CREAM, 12, 0, 5, 4)
    }
  })
}

/** Black, with red legs, 16 by 16. It looks at you, and then it looks at your pocket. */
export function paintChough(look: string) {
  return picture(18, 18, (brush) => {
    shade(brush, 3, 15, 10, 3)
    for (const leg of [6, 9])
      box(brush, '#E8402E', leg, 12, 1, 5)
    roundThing(brush, '#33304A', 1, 6, 13, 8)
    outlined(brush, '#33304A', 0, 7, 4, 4)
    box(brush, '#5A5280', 5, 8, 5, 1)
    const [x, y] = look === 'pecking' ? [10, 9] : [9, 2]
    roundThing(brush, '#33304A', x, y, 7, 7)
    box(brush, look === 'blinking' ? '#33304A' : CREAM, x + 3, y + 2, 1, 1)
    line(brush, '#E8402E', x + 6, y + 3, x + 7, y + 5)
  })
}
