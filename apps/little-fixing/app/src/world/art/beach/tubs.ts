import type { Tub } from '@ld/little-fixing-core'
import type { Tones } from '../kit/colours'
import type { Brush } from '../paint'
import { icon, ICON_SIZE } from '../icons'
import { TONES } from '../kit/colours'
import { FLOORS } from '../kit/floors'
import { writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { backWall } from '../kit/rooms'
import { oval } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, scatter, shade } from '../paint'
import { mark } from './big-bits'

/** Dov’s belt, and the three tubs under it: small for his shop, and as big as you like for the page where you use them. */

const TUB_TONES: Record<Tub, Tones> = { 'tops': TONES.yellow, 'rope': TONES.blue, 'not-plastic': TONES.steel }
/** What each tub has on the front of it. The last one is crossed out. */
const TUB_SIGNS: Record<Tub, string> = { 'tops': 'milk-top', 'rope': 'blue-rope', 'not-plastic': 'shell' }

/** From the top of a tub down to its front lip. What goes in goes in behind that. */
export const MOUTH = 12

/** The inside of it, and the far side of the rim. */
export function paintTubBack(tub: Tub, wide: number, tall: number) {
  const { main, dark, shade: low } = TUB_TONES[tub]
  return picture(wide, tall, (brush) => {
    oval(brush, PLUM, 0, 0, wide, MOUTH + 3)
    oval(brush, main, 1, 1, wide - 2, MOUTH + 1)
    oval(brush, PLUM, 2, 2, wide - 4, MOUTH - 1)
    oval(brush, dark, 3, 3, wide - 6, MOUTH - 2)
    oval(brush, low, 6, 6, wide - 12, MOUTH - 5)
  })
}

/** The front, which hides whatever is in it. There is a cream label for its name, with its picture over that. */
export function paintTubFront(tub: Tub, wide: number, tall: number, isLit = false) {
  const { light, main, shade: low, dark } = TUB_TONES[tub]
  // The mouth curves down in the middle, and the sides come in towards the bottom, so that they stack.
  const lipAt = (x: number) => Math.round(MOUTH / 2 + 1 + (MOUTH / 2) * Math.sqrt(Math.max(0, 1 - ((x - wide / 2 + 0.5) / (wide / 2)) ** 2)))
  const isIn = (x: number, y: number) => {
    const from = Math.min(x, wide - 1 - x)
    return from >= Math.round(y / tall * 4) && y >= lipAt(x) && y < tall - Math.max(0, 6 - from)
  }
  return picture(wide, tall, (brush) => {
    for (let y = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++) {
        if (!isIn(x, y))
          continue
        const isEdge = !isIn(x - 1, y) || !isIn(x + 1, y) || !isIn(x, y + 1) || !isIn(x, y - 1)
        const under = y - lipAt(x)
        box(brush, isEdge ? PLUM : under < 3 ? (isLit ? '#FFFFFF' : light) : under === 5 ? dark : x < wide * 0.16 ? light : x > wide * 0.84 ? low : main, x, y, 1, 1)
      }
    }
    sign(brush, tub, Math.round(wide / 2 - ICON_SIZE / 2) - 1, MOUTH + 6)
  })
}

function sign(brush: Brush, tub: Tub, x: number, y: number) {
  oval(brush, PLUM, x - 1, y - 1, ICON_SIZE + 4, ICON_SIZE + 4)
  oval(brush, CREAM, x, y, ICON_SIZE + 2, ICON_SIZE + 2)
  brush.drawImage(icon(TUB_SIGNS[tub]), x + 1, y + 1)
  if (tub !== 'not-plastic')
    return
  // Struck through: this is where things go that are not to be melted, whatever they look like.
  for (let step = 0; step < ICON_SIZE - 1; step++)
    box(brush, '#B23F3A', x + 2 + step, y + ICON_SIZE - 1 - step, 2, 2)
}

/** How tall the belt is, rollers and all. */
export const BELT = 40

/** One stretch of belt that joins on to itself, 16 wide, so it can go along for as long as it likes. */
export function paintBelt() {
  return picture(16, BELT, (brush) => {
    box(brush, PLUM, 0, 0, 16, BELT)
    box(brush, '#5A5280', 0, 1, 16, 28)
    box(brush, '#6B6490', 0, 1, 16, 2)
    box(brush, '#4A4270', 0, 1, 1, 28)
    box(brush, '#6B6490', 1, 3, 1, 26)
    box(brush, '#3E3763', 0, 26, 16, 3)
  })
}

/** What the belt runs on, for the same stretch. It stays where it is. */
export function paintRollers(wide: number) {
  return picture(wide, 11, (brush) => {
    box(brush, PLUM, 0, 0, wide, 11)
    box(brush, '#98A1B3', 0, 1, wide, 8)
    box(brush, '#C9CED8', 0, 1, wide, 2)
    box(brush, '#6B748A', 0, 8, wide, 1)
    for (let x = 4; x < wide; x += 14) {
      oval(brush, PLUM, x, 1, 7, 7)
      oval(brush, '#6B748A', x + 1, 2, 5, 5)
      box(brush, '#EEF2F6', x + 2, 3, 1, 1)
    }
  })
}

/** How much wall there has to be, with the belt in front of the bottom of it. */
const NOTICE_NEEDS = 78

/** Pinned up where you can see it from the belt, if there is room: the two marks to look for. 64 by 42. */
function notice(brush: Brush, x: number, y: number) {
  shade(brush, x + 2, y + 42, 62, 2)
  outlined(brush, CREAM, x, y, 64, 42)
  writeMiddle(brush, 'These melt', x, y + 4, 64, PLUM)
  for (const [across, number, colour] of [[2, 2, '#33669B'], [32, 5, '#B23F3A']] as const) {
    brush.save()
    brush.translate(x + across, y + 11)
    mark(brush, number, colour, CREAM)
    brush.restore()
  }
  for (const pin of [x + 3, x + 59])
    box(brush, '#B23F3A', pin, y + 2, 2, 2)
}

/** The back of Dov’s shop, for behind it all. `floorFrom` is where his wall stops. */
export function paintBackOfShop(width: number, height: number, floorFrom: number) {
  return picture(width, height, (brush) => {
    FLOORS.paleBoards(brush, 0, floorFrom, width, height - floorFrom)
    if (floorFrom > 0)
      backWall(brush, 0, 0, width, floorFrom, { wall: PAPERS.bluePlanks, foot: FEET.white })
    if (floorFrom > NOTICE_NEEDS)
      notice(brush, Math.round(width / 2) - 32, Math.round((floorFrom - NOTICE_NEEDS) / 2) + 6)
    shade(brush, 0, floorFrom, width, 4, 0.2)
  })
}

/** In the shop itself: 48 by 32. There is always a bit of something on the belt. */
export function paintSortingTubs(isWaiting: boolean) {
  return picture(48, 32, (brush) => {
    shade(brush, 1, 28, 47, 4)
    outlined(brush, '#5A5280', 0, 3, 48, 9)
    box(brush, '#6B6490', 1, 4, 46, 1)
    for (let x = 6; x < 47; x += 6)
      box(brush, '#4A4270', x, 5, 1, 6)
    outlined(brush, '#98A1B3', 0, 11, 48, 6)
    for (let x = 4; x < 46; x += 8)
      box(brush, '#6B748A', x, 13, 2, 2)
    if (isWaiting) {
      for (const [index, colour] of ['#7F97F2', '#FFF3DC', '#FFA765', '#48B06E', '#E8604E'].entries())
        outlined(brush, colour, 3 + index * 9, 2 + Math.round(scatter(index, 1, 241) * 3), 6, 5)
    }
    for (const [index, tub] of (['tops', 'rope', 'not-plastic'] as const).entries()) {
      const { light, main, dark } = TUB_TONES[tub]
      const x = index * 16 + 1
      outlined(brush, main, x, 15, 14, 16)
      box(brush, dark, x + 1, 16, 12, 4)
      box(brush, light, x + 1, 20, 12, 1)
      box(brush, CREAM, x + 3, 22, 8, 6)
      box(brush, ['#7F97F2', '#48B06E', '#B23F3A'][index]!, x + 5, 24, 4, 2)
    }
  })
}

/** How wide and tall a big spool is. */
export const BIG_SPOOL = { width: 72, height: 64 }
/** How many pictures of it there are, from bare to full. */
export const TURNS = 12

const EVEN = ['#EBCB7A', '#E2B96A', '#F3DDA6', '#D8AE5E'] as const
const SPECKS = ['#4FA8A0', '#FFFDF4', '#7F97F2', '#E8604E'] as const
const LUMPS = ['#8A5A3C', '#5E8A72', '#98A1B3', '#B98F3E'] as const

/** Your own filament going on to a spool, a row at a time. Even, it is sand with specks in it. Lumpy, it is porridge. */
export function paintBigSpool(turn: number, isLumpy: boolean) {
  const { width, height } = BIG_SPOOL
  return picture(width, height, (brush) => {
    const [from, wide] = [12, width - 24]
    // The middle of it, before there is anything on it.
    box(brush, PLUM, from, 18, wide, 28)
    box(brush, '#7D74A8', from, 20, wide, 24)
    box(brush, '#9C98B2', from, 21, wide, 4)
    const deep = Math.round(turn / TURNS * 9)
    if (turn > 0)
      wound(brush, from, wide, 20 - deep, 24 + deep * 2, isLumpy)
    for (const x of [2, width - 12]) {
      outlined(brush, '#4A4270', x, 2, 10, height - 5)
      box(brush, '#7D74A8', x + 1, 3, 3, height - 7)
      box(brush, '#5A5280', x + 4, 3, 2, height - 7)
    }
    shade(brush, 6, height - 4, width - 10, 4)
  })
}

function wound(brush: Brush, from: number, wide: number, top: number, tall: number, isLumpy: boolean) {
  box(brush, PLUM, from, top - 1, wide, tall + 2)
  for (let x = 0; x < wide; x += 3) {
    // Lumpy filament will not lie down next to itself.
    const wander = isLumpy ? Math.round(Math.sin(x * 1.3) * 1.6) : 0
    const tone = EVEN[(x / 3 + (isLumpy ? Math.floor(scatter(x, 1, 251) * 3) : 0)) % 2]!
    box(brush, tone, from + x, top + wander, 3, tall)
    box(brush, EVEN[2], from + x, top + wander, 2, Math.round(tall * 0.3))
    box(brush, EVEN[3], from + x, top + wander + Math.round(tall * 0.78), 3, Math.ceil(tall * 0.22))
    box(brush, '#C1954A', from + x + 2, top + wander, 1, tall)
  }
  for (let speck = 0; speck < 46; speck++) {
    const [x, y] = [scatter(speck, 1, 252) * (wide - 2), scatter(speck, 2, 252) * (tall - 2)]
    box(brush, SPECKS[speck % SPECKS.length]!, Math.round(from + x), Math.round(top + y), 1, 1)
  }
  if (!isLumpy)
    return
  for (let lump = 0; lump < 11; lump++) {
    const size = 5 + Math.floor(scatter(lump, 3, 253) * 5)
    const x = Math.round(from + scatter(lump, 1, 253) * (wide - size))
    const y = Math.round(top - 3 + scatter(lump, 2, 253) * (tall - size + 6))
    oval(brush, PLUM, x - 1, y - 1, size + 2, size + 2)
    oval(brush, LUMPS[lump % LUMPS.length]!, x, y, size, size)
    box(brush, 'rgba(255, 255, 255, 0.5)', x + 1, y + 1, 2, 1)
  }
}
