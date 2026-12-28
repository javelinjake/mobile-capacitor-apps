import type { Brush } from '../paint'
import { line, pick } from '../kit/shapes'
import { box, CORAL, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** What comes up by itself: a different one for each month that has one. Clumps stand in the grass, 26 by 22 or so. */

const STALK = { light: '#6CBB5C', dark: '#2E7D46' }

/** Leaves like straps, up out of one place, `tall` at the middle. */
function blades(brush: Brush, x: number, feet: number, tall: number, count = 5) {
  for (let blade = 0; blade < count; blade++) {
    const lean = blade - Math.floor(count / 2)
    const high = tall - Math.abs(lean) * 2
    line(brush, blade % 2 === 0 ? STALK.dark : STALK.light, x + lean, feet, x + Math.round(lean * 1.8), feet - high)
  }
}

type Bloom = (brush: Brush, x: number, y: number, which: number) => void

/** Several stalks of one flower, near ones in front. `at` is where each stands, and how tall it is. */
function clump(width: number, height: number, stalks: readonly (readonly [number, number, number])[], bloom: Bloom, leafy = 6) {
  return () => picture(width, height, (brush) => {
    shade(brush, 1, height - 3, width - 2, 3, 0.2)
    for (const [index, [x, up, tall]] of stalks.entries()) {
      const feet = height - 2 - up
      blades(brush, x, feet, leafy, 3)
      box(brush, index % 2 === 0 ? STALK.dark : STALK.light, x, feet - tall, 1, tall)
      bloom(brush, x, feet - tall, index)
    }
  })
}

/** Bells down one stalk from its tip, small ones at the top. Each is x, its feet from the bottom, how tall, and whether it is a white one. */
const SPIRES = [[8, 5, 27, false], [21, 4, 30, false], [15, 1, 23, true], [27, 0, 17, false], [3, 0, 16, false]] as const

/** June. Taller than you would think, and speckled inside: 31 by 38. */
export function paintFoxgloves() {
  return picture(31, 38, (brush) => {
    shade(brush, 1, 35, 29, 3, 0.2)
    for (const [x, up, tall, isWhite] of SPIRES) {
      const feet = 36 - up
      const [light, face, dark] = isWhite ? ['#FFFDF4', '#F4DCEA', '#D2A6C2'] : ['#F6B4D8', '#D8619F', '#9C3974']
      for (const side of [-1, 1]) {
        box(brush, PLUM, x + side * 2 - 2, feet - 4, 5, 5)
        box(brush, side < 0 ? STALK.light : STALK.dark, x + side * 2 - 1, feet - 3, 3, 3)
      }
      box(brush, STALK.dark, x, feet - tall + 2, 1, tall - 2)
      const bells = Math.floor((tall - 8) / 3)
      for (let bell = 0; bell < bells; bell++) {
        const top = feet - tall + 2 + bell * 3
        const wide = bell === 0 ? 1 : 2
        const side = bell % 2 === 0 ? 0 : -wide
        box(brush, PLUM, x + side - 1, top, wide + 3, 3)
        box(brush, face, x + side, top, wide + 1, 2)
        box(brush, light, x + side, top, 1, 1)
        box(brush, dark, x + side + wide, top + 1, 1, 1)
      }
      box(brush, STALK.light, x, feet - tall, 1, 2)
    }
  })
}

/** March. */
export const paintDaffodils = clump(28, 20, [[6, 5, 10], [14, 6, 11], [22, 5, 9], [10, 1, 11], [18, 1, 12], [24, 0, 8], [4, 0, 8]], (brush, x, y, which) => {
  const petals = which % 3 === 1 ? '#FFF6C9' : '#FFD93D'
  box(brush, PLUM, x - 3, y - 1, 7, 3)
  box(brush, PLUM, x - 1, y - 3, 3, 7)
  box(brush, petals, x - 2, y - 1, 5, 3)
  box(brush, petals, x - 1, y - 2, 3, 5)
  box(brush, '#F2952C', x - 1, y - 1, 3, 2)
  box(brush, '#FFC04A', x - 1, y - 1, 1, 1)
}, 8)

const TULIPS = [['#FF8A7A', CORAL, '#B23F3A'], ['#FFE98A', '#FFD93D', '#D99A1E'], ['#FBC3D8', '#F093B4', '#C4628C'], ['#FFFFFF', '#FFF3DC', '#D9CFC0']] as const

function tulip(brush: Brush, x: number, y: number, which: number) {
  const [light, face, dark] = TULIPS[which % TULIPS.length]!
  box(brush, PLUM, x - 2, y - 3, 5, 6)
  box(brush, face, x - 1, y - 3, 3, 5)
  box(brush, light, x - 1, y - 3, 1, 4)
  box(brush, dark, x + 1, y - 1, 1, 3)
  box(brush, PLUM, x, y - 3, 1, 1)
}

/** April, in a clump. */
export const paintTulips = clump(26, 21, [[5, 5, 10], [13, 6, 11], [21, 5, 10], [9, 1, 10], [17, 1, 11], [23, 0, 8], [2, 0, 8]], tulip, 7)

/** April, in a row, as somebody with a ruler planted them: any width, 16 tall. */
export function paintTulipRow(width: number) {
  return picture(width, 16, (brush) => {
    shade(brush, 0, 13, width, 3, 0.2)
    for (let x = 3, which = 0; x < width - 2; x += 6, which++) {
      blades(brush, x, 14, 6, 3)
      box(brush, STALK.dark, x, 6, 1, 8)
      tulip(brush, x, 5 - (which % 2), which)
    }
  })
}

/** February, and first. Low, so they are a patch and not a plant: 34 by 14. */
export function paintSnowdrops() {
  return picture(34, 14, (brush) => {
    for (let drop = 0; drop < 17; drop++) {
      const x = 2 + Math.floor(scatter(drop, 1, 851) * 29)
      const y = 3 + Math.floor(drop / 17 * 8)
      box(brush, STALK.dark, x, y, 1, 4)
      box(brush, STALK.light, x + 2, y + 1, 1, 3)
      box(brush, PLUM, x - 1, y - 1, 3, 1)
      box(brush, '#FFFFFF', x - 1, y, 2, 2)
      box(brush, '#C9E6C0', x - 1, y + 2, 1, 1)
    }
  })
}

/** Lying about: thick in the middle and thinner to the ends, `width` by `height`, flat enough to walk over. */
function patch(width: number, height: number, colours: readonly string[], count: number, isBig = false) {
  return picture(width, height, (brush) => {
    for (let bit = 0; bit < count; bit++) {
      // Two rolls added together land near the middle more often than not.
      const across = scatter(bit, width, 853) * 0.62 + scatter(bit, height, 856) * 0.38
      const [x, y] = [Math.round(across * (width - 4)), Math.round(scatter(bit, height, 854) * (height - 4))]
      const colour = pick(colours, bit, width, 855)
      if (isBig)
        box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 2, 2, 1)
      box(brush, colour, x, y + (bit % 2), isBig ? 3 : 2, 1)
      if (bit % 3 !== 0)
        box(brush, colour, x + 1, y, 1, isBig ? 3 : 1)
    }
  })
}

/** Leaves to walk through. */
export const paintLeaves = (width: number, height: number) => patch(width, height, ['#C4622D', '#E09A3A', '#D9762E', '#9A4527', '#E8B84A'], Math.round(width * height / 17), true)

/** Most of the cherry, by the end of April. */
export const paintPetals = (width: number, height: number) => patch(width, height, ['#FFFFFF', '#FFE3EC', '#F7B9CC'], Math.round(width * height / 20))

/** Tall ones, for August: three or so against a fence, 34 by 44. */
export function paintTallSunflowers() {
  return picture(38, 46, (brush) => {
    shade(brush, 2, 43, 34, 3)
    for (const [x, top, size] of [[8, 8, 11], [28, 11, 11], [18, 1, 13]] as const) {
      box(brush, PLUM, x - 1, top + 6, 3, 38 - top)
      box(brush, STALK.light, x, top + 6, 1, 37 - top)
      for (const [side, down] of [[-7, 20], [2, 26]] as const) {
        box(brush, PLUM, x + side - 1, top + down - 1, 8, 5)
        box(brush, '#4F9A44', x + side, top + down, 6, 3)
        box(brush, STALK.light, x + side, top + down, 4, 1)
      }
      const left = x - Math.floor(size / 2)
      box(brush, PLUM, left + 2, top - 1, size - 4, size + 2)
      box(brush, PLUM, left - 1, top + 2, size + 2, size - 4)
      box(brush, PLUM, left, top, size, size)
      box(brush, YELLOW, left + 1, top + 1, size - 2, size - 2)
      box(brush, YELLOW, left + 3, top, size - 6, size)
      box(brush, YELLOW, left, top + 3, size, size - 6)
      box(brush, '#FFE08A', left + 2, top + 1, size - 6, 2)
      box(brush, '#C98622', left + 3, top + size - 2, size - 5, 1)
      box(brush, '#5B3426', left + 3, top + 3, size - 6, size - 6)
      box(brush, '#8A5A3C', left + 3, top + 3, 2, 2)
    }
  })
}
