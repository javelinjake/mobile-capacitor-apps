import type { Brush } from '../paint'
import { oval, pick } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../paint'

/** The lighthouse: 98 across and 238 tall, taller than the screen. Its door is in the middle. And its light, once there is one. */

const WIDE = 98
const TALL = 238
const MIDDLE = WIDE / 2
/** Where the tower starts under the gallery, and where it stands on its foot. */
const TOWER = { top: 62, bottom: 226 }
const BANDS = 7

const halfAt = (y: number) => Math.round(18 + (y - TOWER.top) / (TOWER.bottom - TOWER.top) * 17)

/** Red and cream by turns, red at both ends. The light comes from the left. */
const RED = { light: '#FF8A72', face: CORAL, shade: '#C64A40', dark: '#A03A38' }
const WHITE = { light: '#FFFFFF', face: '#F6EFE4', shade: '#D6CFC9', dark: '#BDB3AF' }

export function paintLighthouse(isLit: boolean) {
  return picture(WIDE, TALL, (brush) => {
    tower(brush)
    foot(brush)
    gallery(brush)
    lanternRoom(brush, isLit)
    dome(brush)
    for (const [x, y] of [[MIDDLE - 5, 82], [MIDDLE + 1, 122], [MIDDLE - 7, 160]] as const)
      slit(brush, x, y)
  })
}

function tower(brush: Brush) {
  const deep = (TOWER.bottom - TOWER.top) / BANDS
  for (let y = TOWER.top; y < TOWER.bottom; y++) {
    const half = halfAt(y)
    const band = Math.floor((y - TOWER.top) / deep)
    const paint = band % 2 === 0 ? RED : WHITE
    const wide = half * 2
    const left = MIDDLE - half
    box(brush, PLUM, left - 1, y, wide + 2, 1)
    box(brush, paint.face, left, y, wide, 1)
    box(brush, paint.light, left, y, Math.round(wide * 0.12), 1)
    box(brush, paint.shade, left + Math.round(wide * 0.66), y, wide - Math.round(wide * 0.66), 1)
    box(brush, paint.dark, left + Math.round(wide * 0.86), y, wide - Math.round(wide * 0.86), 1)
  }
  // Paint that has had twenty winters: a few stones showing, and a line where each band meets the next.
  for (let band = 1; band < BANDS; band++) {
    const y = Math.round(TOWER.top + band * deep)
    box(brush, 'rgba(32, 18, 58, 0.2)', MIDDLE - halfAt(y), y, halfAt(y) * 2, 1)
  }
  for (let row = 0; row < 15; row++) {
    const y = TOWER.top + 8 + row * 11
    const half = halfAt(y)
    const x = MIDDLE - half + 6 + Math.round(pick([0.05, 0.2, 0.35, 0.5, 0.62], row, 1, 321) * half * 2)
    const isRed = Math.floor((y - TOWER.top) / deep) % 2 === 0
    if (x + 9 > MIDDLE + half)
      continue
    box(brush, isRed ? '#C64A40' : '#D6CFC9', x, y, 9, 1)
    box(brush, isRed ? '#C64A40' : '#D6CFC9', x + (row % 2) * 8, y - 4, 1, 4)
  }
}

/** A stone skirt, and one step up to the door. */
function foot(brush: Brush) {
  outlined(brush, '#D6CFC9', 9, 218, 80, 18)
  box(brush, '#F1ECE8', 10, 219, 78, 2)
  box(brush, '#BDB3AF', 62, 221, 26, 14)
  for (let joint = 0; joint < 5; joint++)
    box(brush, '#A79D9C', 18 + joint * 16, 221, 1, 7)
  for (let joint = 0; joint < 6; joint++)
    box(brush, '#A79D9C', 12 + joint * 15, 228, 1, 8)
  box(brush, '#A79D9C', 10, 228, 78, 1)
}

function gallery(brush: Brush) {
  // Brackets, the floor, and the rail in front of the glass.
  for (let step = 0; step < 6; step++) {
    box(brush, PLUM, MIDDLE - 25 + step, 58 + step, 50 - step * 2, 1)
    box(brush, '#4A5A80', MIDDLE - 24 + step, 58 + step, 48 - step * 2, 1)
  }
  outlined(brush, '#33456E', MIDDLE - 28, 52, 56, 7)
  box(brush, '#6F8FCB', MIDDLE - 27, 53, 54, 1)
}

/** The rail goes over the glass, so it is painted after it. */
function rail(brush: Brush) {
  box(brush, PLUM, MIDDLE - 27, 42, 54, 2)
  box(brush, '#4F6FA8', MIDDLE - 26, 42, 52, 1)
  for (let post = 0; post < 10; post++)
    box(brush, PLUM, MIDDLE - 27 + post * 6 - (post > 8 ? 1 : 0), 42, 1, 10)
}

function lanternRoom(brush: Brush, isLit: boolean) {
  outlined(brush, '#33456E', MIDDLE - 17, 20, 34, 33)
  box(brush, isLit ? '#FFE9A8' : '#3E4C70', MIDDLE - 15, 22, 30, 29)
  if (isLit) {
    oval(brush, '#FFF3C4', MIDDLE - 11, 24, 22, 24)
    oval(brush, '#FFFFFF', MIDDLE - 6, 28, 12, 16)
  }
  else {
    // The lens is still in there, under twenty years of salt.
    oval(brush, '#55658C', MIDDLE - 9, 26, 18, 22)
    oval(brush, '#6E7FA6', MIDDLE - 5, 29, 8, 14)
    box(brush, '#8FA0C4', MIDDLE - 14, 23, 5, 8)
    box(brush, '#8FA0C4', MIDDLE - 14, 32, 3, 2)
  }
  for (const bar of [-6, 5])
    box(brush, '#33456E', MIDDLE + bar, 21, 2, 31)
  box(brush, '#33456E', MIDDLE - 16, 35, 32, 1)
  rail(brush)
}

function dome(brush: Brush) {
  for (let row = 0; row < 14; row++) {
    const half = Math.round(21 * Math.sqrt(1 - ((13 - row) / 14.5) ** 2))
    box(brush, PLUM, MIDDLE - half - 1, 7 + row, half * 2 + 2, 1)
    box(brush, '#33456E', MIDDLE - half, 7 + row, half * 2, 1)
    box(brush, '#4F6FA8', MIDDLE - half + 2, 7 + row, Math.max(2, Math.round(half * 0.5)), 1)
  }
  box(brush, PLUM, MIDDLE - 23, 20, 46, 2)
  outlined(brush, YELLOW, MIDDLE - 3, 2, 6, 6)
  box(brush, PLUM, MIDDLE - 1, 0, 2, 3)
}

function slit(brush: Brush, x: number, y: number) {
  outlined(brush, '#33456E', x, y, 9, 13)
  box(brush, '#6FA9C9', x + 2, y + 2, 5, 9)
  box(brush, '#A9D6E8', x + 2, y + 2, 2, 4)
  box(brush, '#BDB3AF', x - 1, y + 13, 11, 2)
}

/** Its door, 24 by 36. Shut, with a square hole where the handle was. Then open, with the handle on it and the stairs inside. */
/** Open without its handle is how it stands once that has cracked: the way up is still there, and half of the handle is on the step. */
export function paintLighthouseDoor(isOpen: boolean, hasHandle = true) {
  return picture(26, 36, (brush) => {
    oval(brush, PLUM, 1, 0, 24, 24)
    box(brush, PLUM, 1, 12, 24, 24)
    oval(brush, '#D6CFC9', 2, 1, 22, 22)
    box(brush, '#D6CFC9', 2, 12, 22, 23)
    oval(brush, PLUM, 4, 4, 18, 18)
    box(brush, PLUM, 4, 13, 18, 22)
    if (!isOpen) {
      oval(brush, '#2B8C7E', 5, 5, 16, 16)
      box(brush, '#2B8C7E', 5, 13, 16, 21)
      for (const plank of [9, 13, 17])
        box(brush, '#1E6B62', plank, 6, 1, 28)
      for (const hinge of [11, 26]) {
        box(brush, PLUM, 5, hinge, 9, 2)
        box(brush, '#8E8598', 5, hinge, 8, 1)
      }
      // The square hole, 8 millimetres across. You have seen one before.
      outlined(brush, '#D9CFC0', 15, 17, 6, 7)
      box(brush, PLUM, 17, 19, 2, 3)
      return
    }
    oval(brush, '#4A3558', 5, 5, 16, 16)
    box(brush, '#4A3558', 5, 13, 16, 21)
    // The first few stairs, going up and round.
    for (let step = 0; step < 4; step++) {
      box(brush, '#8E8598', 10 + step * 2, 30 - step * 4, 11 - step * 2, 4)
      box(brush, '#C6BCCB', 10 + step * 2, 30 - step * 4, 11 - step * 2, 1)
    }
    box(brush, PLUM, 4, 8, 6, 27)
    box(brush, '#2B8C7E', 5, 8, 4, 26)
    box(brush, '#48BDAA', 5, 8, 1, 26)
    box(brush, CREAM, 6, 34, 14, 1)
    if (hasHandle) {
      outlined(brush, CORAL, 5, 18, 6, 4)
      return
    }
    outlined(brush, '#D9CFC0', 5, 17, 5, 7)
    box(brush, PLUM, 6, 19, 2, 3)
    outlined(brush, CORAL, 13, 32, 6, 4)
  })
}

/** The lantern alight, for a sprite that shines, the same size as the tower. */
export function paintLanternLit() {
  return picture(WIDE, TALL, (brush) => {
    box(brush, '#FFE9A8', MIDDLE - 15, 22, 9, 29)
    box(brush, '#FFF3C4', MIDDLE - 4, 22, 9, 29)
    box(brush, '#FFE9A8', MIDDLE + 7, 22, 8, 29)
    oval(brush, '#FFFFFF', MIDDLE - 7, 26, 14, 20)
    rail(brush)
  })
}

/** How many ways the beam is painted, from out to the left, round by you, to out at the right. */
export const BEAMS = 17
/** How far it goes, across and down. */
const REACH = { x: 640, y: 420 }
/** How wide it is by the time it gets there. */
const SPREAD = 0.18

/** The way the beam points: 0 is right, a quarter turn is straight at you. */
const angleOf = (index: number) => Math.PI * (0.965 - index / (BEAMS - 1) * 0.93)

/** One edge of the beam, `side` of its middle, that far along. */
function beamPoint(index: number, along: number, side: number) {
  const angle = angleOf(index) + side * SPREAD
  return { x: Math.cos(angle) * REACH.x * along, y: Math.sin(angle) * REACH.y * along }
}

/** Where a beam's picture goes, counted from the lantern. */
export function beamBox(index: number) {
  const points = [-1, 0, 1].map(side => beamPoint(index, 1, side))
  const left = Math.floor(Math.min(0, ...points.map(({ x }) => x)) / 2) * 2
  const right = Math.ceil(Math.max(0, ...points.map(({ x }) => x)))
  const top = Math.floor(Math.min(0, ...points.map(({ y }) => y)) / 2) * 2
  const bottom = Math.ceil(Math.max(0, ...points.map(({ y }) => y)))
  return { left, top, width: Math.max(4, right - left), height: Math.max(4, bottom - top) }
}

/** From the lantern outwards: how far along each step ends, and how bright it is. */
const FADES = [[0.14, 0.62], [0.32, 0.46], [0.56, 0.34], [0.8, 0.24], [1, 0.14]] as const

/** The beam, in steps like the lamplight. Brightest by the glass and along its middle. */
export function paintBeam(index: number) {
  const { left, top, width, height } = beamBox(index)
  return picture(width, height, (brush) => {
    const middle = angleOf(index)
    for (let y = 0; y < height; y += 2) {
      let from = 0
      let was = 0
      for (let x = 0; x <= width; x += 2) {
        const now = x < width ? brightness(left + x + 1, top + y + 1, middle) : 0
        if (now === was)
          continue
        if (was > 0) {
          brush.fillStyle = `rgba(255, 243, 196, ${was})`
          brush.fillRect(from, y, x - from, 2)
        }
        from = x
        was = now
      }
    }
  })
}

function brightness(x: number, y: number, middle: number): number {
  const across = x / REACH.x
  const down = y / REACH.y
  const along = Math.hypot(across, down)
  const off = Math.abs(Math.atan2(down, across) - middle)
  if (along > 1 || along < 0.02 || off > SPREAD)
    return 0
  const [, strength] = FADES.find(([end]) => along <= end)!
  return off < SPREAD * 0.5 ? strength : Math.round(strength * 55) / 100
}
