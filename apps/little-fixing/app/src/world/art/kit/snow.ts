import type { Brush } from '../paint'
import { box, picture, scatter } from '../paint'
import { SNOW, snowNow } from './months'

/** Snow, where it has come down and stayed: on whatever faces up. */

/** How deep it is this far along something, in whole pixels. It never lies quite level. */
function deepAt(along: number, deep: number, salt: number) {
  return Math.max(1, Math.round(deep * (0.7 + 0.3 * Math.sin(along / 5 + salt)) + (scatter(Math.floor(along / 3), salt, 841) - 0.5) * 1.6))
}

/**
 * Lies along the top of something flat, `width` across, with the top of the snow a pixel above y. When there is only a bit
 * of snow left it is in patches. Nothing at all when there is none, so anything can ask for it.
 */
export function snowAlong(brush: Brush, x: number, y: number, width: number, deep = 3) {
  const lying = snowNow()
  if (lying === 0)
    return
  for (let along = 0; along < width; along++) {
    if (lying === 1 && isMelted(x + along, y))
      continue
    const down = lying === 1 ? Math.max(1, deepAt(along + x, deep, y) - 1) : deepAt(along + x, deep, y)
    box(brush, SNOW.face, x + along, y - 1, 1, down + 1)
    box(brush, SNOW.top, x + along, y - 1, 1, 1)
    box(brush, SNOW.shade, x + along, y + down, 1, 1)
  }
}

/** Where the last of it has gone from: long stretches, and always the same ones. */
function isMelted(x: number, y: number) {
  return Math.sin(x / 11 + y) + Math.sin(x / 4.3 + y * 2) * 0.5 > 0.35
}

/** A crown of leaves with snow on it: patches down from the top of a round thing. */
export function snowOnCrown(brush: Brush, x: number, y: number, width: number, height: number) {
  const lying = snowNow()
  if (lying === 0)
    return
  for (let along = 1; along < width - 1; along++) {
    const across = (along + 0.5 - width / 2) / (width / 2)
    const top = Math.round(y + height / 2 * (1 - Math.sqrt(Math.max(0, 1 - across * across))))
    const down = Math.round((lying === 2 ? 0.34 : 0.16) * height * (1 - across * across * 0.6) + (scatter(Math.floor((x + along) / 3), y, 843) - 0.5) * 4)
    if (down < 1)
      continue
    box(brush, SNOW.face, x + along, top, 1, down)
    box(brush, SNOW.top, x + along, top, 1, Math.ceil(down / 2))
    box(brush, SNOW.shade, x + along, top + down, 1, 1)
  }
}

/** A roof that goes up to a point, `tall` rows down from `top`. It is too steep to keep much, and most of that is lower down. */
export function snowOnSpire(brush: Brush, middle: number, top: number, tall: number, halfAt: (row: number) => number) {
  const lying = snowNow()
  if (lying === 0)
    return
  for (let row = 0; row < tall; row++) {
    const half = halfAt(row)
    const deep = Math.round((lying === 2 ? 3 : 1) + row / tall * (lying === 2 ? 6 : 2) + (scatter(Math.floor(row / 2), middle, 845) - 0.5) * 3)
    if (deep < 1 || (lying === 1 && isMelted(row * 2, middle)))
      continue
    box(brush, SNOW.top, middle - half, top + row, deep, 1)
    box(brush, SNOW.shade, middle - half + deep, top + row, 1, 1)
    box(brush, SNOW.face, middle + half - deep, top + row, deep, 1)
  }
}

/** Pixels of clear air there have to be over an edge for snow to have landed on it. */
const OPEN_SKY = 7

/**
 * The same picture after snow: a line of it along every edge that faces the sky, however the thing is shaped. This is how
 * a hundred things that stand about outdoors have snow on them without being drawn again.
 */
export function settled(thing: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height } = thing
  const deep = snowNow()
  const brush = thing.getContext('2d')
  if (!brush || deep === 0)
    return thing
  const { data } = brush.getImageData(0, 0, width, height)
  const isSolid = (x: number, y: number) => (data[(y * width + x) * 4 + 3] ?? 0) > 200
  return picture(width, height, (snowy) => {
    snowy.drawImage(thing, 0, 0)
    for (let x = 0; x < width; x++) {
      let clear = OPEN_SKY
      for (let y = 0; y < height - 6; y++) {
        if (!isSolid(x, y)) {
          clear++
          continue
        }
        if (clear >= OPEN_SKY && !(deep === 1 && isMelted(x, y))) {
          box(snowy, SNOW.top, x, y, 1, deep)
          box(snowy, SNOW.shade, x, y + deep, 1, 1)
        }
        clear = 0
      }
    }
  })
}
