import type { Brush } from '../paint'
import { puddle } from '../kit/roads'
import { oval, pick } from '../kit/shapes'
import { box, picture, PLUM, scatter, stamp } from '../paint'

/** What is in the air: rain, snow and fog to lay over a whole screen, and the small things that blow across it. */

/** A sheet of weather is this big, and goes on for ever in every direction: what runs off one side comes in at the other. */
export const SHEET = 128

/** Something on the sheet at x, y and again wherever it hangs off the edge. */
function wrapped(x: number, y: number, draw: (x: number, y: number) => void) {
  for (const across of [0, -SHEET]) {
    for (const down of [0, -SHEET])
      draw(x + across, y + down)
  }
}

/** Rain: thin strokes leaning the way it falls. The near ones are longer. */
export function paintRainSheet(isNear: boolean) {
  const [count, tall, colour] = isNear ? [22, 11, 'rgba(236, 245, 252, 0.62)'] : [38, 6, 'rgba(214, 228, 242, 0.42)']
  return picture(SHEET, SHEET, (brush) => {
    for (let drop = 0; drop < count; drop++) {
      const [left, top] = [Math.floor(scatter(drop, tall, 901) * SHEET), Math.floor(scatter(drop, tall, 902) * SHEET)]
      wrapped(left, top, (x, y) => {
        for (let row = 0; row < tall; row++)
          box(brush, colour, x + Math.floor(row / 5), y + row, 1, 1)
      })
    }
  })
}

/** Snow: near flakes with a lit side, and far ones that are only dots. */
export function paintSnowSheet(isNear: boolean) {
  return picture(SHEET, SHEET, (brush) => {
    for (let flake = 0; flake < (isNear ? 17 : 34); flake++) {
      const [left, top] = [Math.floor(scatter(flake, 7, isNear ? 903 : 905) * SHEET), Math.floor(scatter(flake, 9, isNear ? 904 : 906) * SHEET)]
      wrapped(left, top, (x, y) => {
        if (!isNear)
          return box(brush, 'rgba(255, 255, 255, 0.8)', x, y, 1, 1)
        box(brush, 'rgba(120, 136, 176, 0.5)', x + 1, y + 1, 2, 2)
        box(brush, '#FFFFFF', x, y, 2, 2)
      })
    }
  })
}

/** Fog: long flat banks, one lying over another. */
export function paintFogSheet(isNear: boolean) {
  return picture(SHEET, SHEET, (brush) => {
    for (let bank = 0; bank < (isNear ? 5 : 7); bank++) {
      const wide = 44 + Math.floor(scatter(bank, 1, isNear ? 907 : 909) * 46)
      const tall = 7 + Math.floor(scatter(bank, 2, 908) * 8)
      const [left, top] = [Math.floor(scatter(bank, 3, isNear ? 907 : 909) * SHEET), Math.round((bank + scatter(bank, 4, 910) * 0.7) * SHEET / (isNear ? 5 : 7))]
      wrapped(left, top, (x, y) => {
        oval(brush, 'rgba(232, 238, 242, 0.3)', x, y, wide, tall)
        oval(brush, 'rgba(240, 244, 247, 0.3)', x + 6, y + 2, wide - 14, tall - 4)
      })
    }
  })
}

/** How far you can see in each ring of the fog round you, and how thick it is past that. In the picture's own pixels. */
const RINGS = [[24, 0.12], [34, 0.26], [46, 0.42], [60, 0.58], [78, 0.72]] as const

/** Fog with a clear place in the middle of it. It is drawn at half size, because nobody has ever seen fog clearly. */
export function paintVeil(size: number) {
  const middle = size / 2
  return picture(size, size, (brush) => {
    for (let y = 0; y < size; y++) {
      const down = Math.abs(y + 0.5 - middle) * 1.25
      const reachAt = (radius: number) => radius <= down ? 0 : Math.round(Math.sqrt(radius ** 2 - down ** 2)) + (y % 2)
      for (const [index, [radius, thick]] of RINGS.entries()) {
        const inner = reachAt(radius)
        const outer = RINGS[index + 1] ? reachAt(RINGS[index + 1]![0]) : middle
        if (outer <= inner)
          continue
        box(brush, `rgba(222, 229, 234, ${thick})`, middle - outer, y, outer - inner, 1)
        box(brush, `rgba(222, 229, 234, ${thick})`, middle + inner, y, outer - inner, 1)
      }
    }
  })
}

/** Where a drop lands, 7 by 4, three frames: a dot, a crown and a ring. */
export function paintSplash(frame: number) {
  const rows = [['.......', '...W...', '..WWW..', '.......'], ['.W...W.', '...W...', '.W.W.W.', '..WWW..'], ['.......', '..WWW..', '.W...W.', '..WWW..']][frame]!
  return picture(7, 4, brush => stamp(brush, rows, { W: frame === 2 ? 'rgba(236, 245, 252, 0.6)' : '#ECF5FC' }))
}

const TURNS: Record<'flat' | 'edge' | 'curl', readonly string[]> = {
  flat: ['.LL.', 'LLLK', '.LK.'],
  edge: ['...L', '.LL.', 'LK..'],
  curl: ['L..L', 'LLLL', '.KK.'],
}
const LEAF_COLOURS = [['#E09A3A', '#9A5A22'], ['#C4622D', '#83391C'], ['#E8B84A', '#A9762A']] as const
const PETAL_COLOURS = [['#FFFFFF', '#F0B8CB'], ['#FFE3EC', '#E79AB4'], ['#F7B9CC', '#D982A0']] as const

/** One leaf, or one petal, 4 by 3, turning over: three frames. */
export const paintLeaf = (which: number, frame: number) => turning(LEAF_COLOURS[which % 3]!, frame)
export const paintPetal = (which: number, frame: number) => turning(PETAL_COLOURS[which % 3]!, frame)

function turning([light, dark]: readonly [string, string], frame: number) {
  return picture(4, 3, brush => stamp(brush, Object.values(TURNS)[frame % 3]!, { L: light, K: dark }))
}

/** Grass and seeds, for a windy day with nothing on the trees or everything still on them. */
export function paintStraw(which: number, frame: number) {
  return picture(5, 3, (brush) => {
    const colour = pick(['#D9C27A', '#A9B45A', '#C9A85A'], which, 3, 911)
    for (let along = 0; along < 4; along++)
      box(brush, colour, along, frame % 2 === 0 ? 1 : along < 2 ? 0 : 2, 1, 1)
  })
}

const SWIFT = [['K.......K', '.KK...KK.', '...KKK...', '....K....'], ['.........', 'KK.....KK', '..KKKKK..', '....K....']]
/** A swift a long way up, 9 by 4: all wing. */
export const paintSwift = (_: number, frame: number) => picture(9, 4, brush => stamp(brush, SWIFT[frame % 2]!, { K: PLUM }))

const GULL = [['WW.......WW', '.GWW...WWG.', '...GWKWG...', '....WWW....'], ['...........', '.WWWW.WWWW.', 'WG..WKW..GW', '....WWW....']]
/** A gull on the wind, 11 by 4. */
export const paintFarGull = (_: number, frame: number) => picture(11, 4, brush => stamp(brush, GULL[frame % 2]!, { W: '#FFFFFF', G: '#8B96AD', K: '#C9D2DE' }))

/** A bee with somewhere to be, 5 by 4. */
export function paintFarBee(_: number, frame: number) {
  return picture(5, 4, brush => stamp(brush, [frame % 2 === 0 ? '.WW..' : '..WW.', 'KYKYK', 'KYKYK', '.KKK.'], { W: 'rgba(255, 255, 255, 0.85)', Y: '#F2B53A', K: PLUM }))
}

/** One spider's thread, going wherever the spider is going, 26 by 6. */
export function paintThread(which: number, frame: number) {
  return picture(26, 6, (brush) => {
    for (let along = 0; along < 26; along++)
      box(brush, along % 7 === 3 ? '#FFFFFF' : 'rgba(255, 255, 255, 0.6)', along, Math.round(2.5 + 2 * Math.sin(along / 5 + which + frame)), 1, 1)
  })
}

/** Breath on a cold day, 8 by 6, three frames: out, spreading, nearly gone. */
export function paintBreath(frame: number) {
  return picture(8, 6, brush => puff(brush, [[2, 2, 3, 2], [1, 1, 5, 4], [0, 0, 8, 5]][frame]!, [0.75, 0.5, 0.26][frame]!))
}

function puff(brush: Brush, [x, y, wide, tall]: readonly number[], thick: number) {
  oval(brush, `rgba(255, 255, 255, ${thick})`, x!, y!, wide!, tall!)
}

/** A puddle with the rain still going into it, four frames: a ring opening at one end, and then at the other. */
export function paintPuddle(wide: number, tall: number, frame: number) {
  return picture(wide, tall, (brush) => {
    puddle(brush, 0, 0, wide, tall)
    const [left, reach] = [frame < 2 ? wide * 0.3 : wide * 0.68, frame % 2 === 0 ? 3 : 7]
    const [x, y] = [Math.round(left - reach / 2), Math.round(tall / 2) - (frame % 2)]
    box(brush, '#ECF5FC', x + 1, y - 1, reach - 2, 1)
    box(brush, '#ECF5FC', x + 1, y + 1 + (frame % 2), reach - 2, 1)
    box(brush, '#ECF5FC', x, y, 1, 1 + (frame % 2))
    box(brush, '#ECF5FC', x + reach - 1, y, 1, 1 + (frame % 2))
  })
}
