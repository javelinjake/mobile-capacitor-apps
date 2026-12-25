/** Small helpers for painting pixel art onto a canvas. Every size here is in art pixels. */

export type Brush = CanvasRenderingContext2D

export const PLUM = '#2A1F3D'
export const CREAM = '#FFF8EA'
export const CORAL = '#E8604E'
export const YELLOW = '#F2B53A'
export const TEAL = '#1FA39A'
/** The dark you fade into, and what is round a room smaller than the screen. */
export const DARK = '#231A33'

export function picture(width: number, height: number, paint: (brush: Brush) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const brush = canvas.getContext('2d')
  // With no canvas (a phone out of memory) the picture is blank rather than the app broken.
  if (brush) {
    brush.imageSmoothingEnabled = false
    paint(brush)
  }
  return canvas
}

/** This month's colour for each of May's, while a place is being painted for a month. Null is as it was drawn. */
let dye: ReadonlyMap<string, string> | null = null

/** Whatever is painted in here has its colours changed. Give null to leave them alone. Use `wearing` in `kit/months.ts`, which knows the colours. */
export function dyed<Painted>(colours: ReadonlyMap<string, string> | null, paint: () => Painted): Painted {
  const before = dye
  dye = colours
  try {
    return paint()
  }
  finally {
    dye = before
  }
}

export function box(brush: Brush, colour: string, x: number, y: number, width: number, height: number) {
  brush.fillStyle = dye?.get(colour) ?? colour
  brush.fillRect(x, y, width, height)
}

/** A filled box with a one-pixel plum outline and its four corner pixels left off. */
export function outlined(brush: Brush, colour: string, x: number, y: number, width: number, height: number) {
  box(brush, PLUM, x + 1, y, width - 2, height)
  box(brush, PLUM, x, y + 1, width, height - 2)
  box(brush, colour, x + 1, y + 1, width - 2, height - 2)
}

/** Paints under everything already there: a soft shadow on the ground. */
export function shade(brush: Brush, x: number, y: number, width: number, height: number, strength = 0.24) {
  box(brush, `rgba(32, 18, 58, ${strength})`, x, y, width, height)
}

/** Stamps rows of letters, one letter a pixel. A dot, or a letter with no colour, is left clear. */
export function stamp(brush: Brush, rows: readonly string[], colours: Record<string, string>, x = 0, y = 0) {
  rows.forEach((row, down) => {
    for (let across = 0; across < row.length; across++) {
      const colour = colours[row[across]!]
      if (colour)
        box(brush, colour, x + across, y + down, 1, 1)
    }
  })
}

/** The same picture facing the other way. */
export function mirrored(source: HTMLCanvasElement): HTMLCanvasElement {
  return picture(source.width, source.height, (brush) => {
    brush.translate(source.width, 0)
    brush.scale(-1, 1)
    brush.drawImage(source, 0, 0)
  })
}

/** Scatter that comes out the same every time: a number from 0 up to 1 for a place. */
export function scatter(x: number, y: number, salt = 0): number {
  let hash = (x * 374761393 + y * 668265263 + salt * 1442695041) | 0
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177)
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296
}

/** Rows of bricks or stones with a gap between them. `tones` are picked at random, stone by stone. */
export function courses(brush: Brush, area: { x: number, y: number, width: number, height: number }, stone: { width: number, height: number }, gap: string, tones: readonly string[], salt = 0) {
  const { x, y, width, height } = area
  brush.save()
  brush.beginPath()
  brush.rect(x, y, width, height)
  brush.clip()
  box(brush, gap, x, y, width, height)
  for (let row = 0; row * stone.height < height; row++) {
    const shift = row % 2 === 0 ? 0 : Math.floor(stone.width / 2)
    for (let column = -1; column * stone.width - shift < width; column++) {
      const tone = tones[Math.floor(scatter(column, row, salt) * tones.length)]!
      box(brush, tone, x + column * stone.width + shift, y + row * stone.height, stone.width - 1, stone.height - 1)
    }
  }
  brush.restore()
}
