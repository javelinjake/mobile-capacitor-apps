import type { Brush } from '../../paint'
import { hillTurf } from '../../kit/ground'
import { flowers, paintPine } from '../../kit/nature'
import { line, oval, pick, sprinkle, within } from '../../kit/shapes'
import { snowAlong } from '../../kit/snow'
import { box, PLUM, scatter } from '../../paint'
import { HIGH } from './layout'

/** What Great Wobbling is up: a mountain behind it, a cliff under it, and a long way down, a valley. */

/** The snow that is there in August as well. */
const OLD_SNOW = { top: '#FFFFFF', face: '#EAF1FA', shade: '#C4D3E8' }

const put = (brush: Brush, sprite: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(sprite, x, feet - sprite.height)

/** The sky, paler as it comes down. */
export function highSky(brush: Brush, x: number, y: number, width: number, height: number) {
  const bands = ['#8CCBEF', '#99D3F2', '#A7DBF4', '#B7E3F6', '#C8EBF7', '#DAF2F7']
  const deep = height / bands.length
  bands.forEach((colour, band) => {
    const top = y + Math.round(band * deep)
    box(brush, colour, x, top, width, Math.ceil(deep) + 1)
    for (let across = 0; across < width; across += 4) {
      if (band > 0 && scatter(x + across, band, 861) < 0.5)
        box(brush, colour, x + across, top - 2, 4, 2)
    }
  })
}

interface Peak { x: number, top: number, half: number }

/**
 * One mountain, with the sun on the left of it. The line down the middle wanders, and the snow on the top comes down in
 * points: `snowy` is how much of it is white.
 */
export function peak(brush: Brush, { x, top, half }: Peak, foot: number, snowy: number, tones: { light: string, main: string, shade: string, dark: string } = { light: HIGH.rockLight, main: HIGH.rock, shade: HIGH.rockShade, dark: HIGH.rockDark }) {
  const tall = foot - top
  const edge = (row: number, side: number) => Math.round(half * row / tall + (scatter(Math.floor(row / 5), side + x, 875) - 0.5) * Math.min(9, row / 4))
  for (let row = 0; row < tall; row++) {
    const [left, right] = [x - edge(row, 1) - 1, x + edge(row, 2) + 1]
    const middle = Math.max(left + 1, Math.min(right - 1, Math.round(x + Math.sin(row / 15 + x) * Math.min(12, row / 5) + Math.sin(row / 5) * Math.min(4, row / 9))))
    const y = top + row
    box(brush, tones.main, left, y, middle - left, 1)
    box(brush, tones.shade, middle, y, right - middle, 1)
    // Folds running down it, one on each side.
    const [near, off] = [Math.round((middle - left) * 0.52 + Math.sin(row / 7) * 2), Math.round((right - middle) * 0.5 + Math.sin(row / 9 + 2) * 2)]
    if (row > 16) {
      box(brush, tones.light, left + near, y, Math.max(2, Math.round((middle - left) * 0.24)), 1)
      box(brush, tones.dark, middle + off, y, Math.max(2, Math.round((right - middle) * 0.2)), 1)
    }
    box(brush, PLUM, left - 1, y, 1, 1)
    box(brush, PLUM, right, y, 1, 1)
    const isCap = (across: number) => row < snowy * tall * (0.55 + 0.45 * scatter(Math.floor(across / 5), x, 877)) + Math.sin(across / 4) * 4
    for (let across = left; across < right; across++) {
      if (isCap(across))
        box(brush, across < middle ? OLD_SNOW.top : OLD_SNOW.shade, across, y, 1, 1)
    }
  }
}

/** A patch of snow lying in a hollow, whatever month it is. */
export function hollowOfSnow(brush: Brush, x: number, y: number, width: number, height: number, salt = 0) {
  for (let row = 0; row < height; row++) {
    const share = Math.sin((row + 1) / (height + 1) * Math.PI)
    const wander = Math.round(Math.sin(row / 3 + salt) * 3)
    const half = Math.round(width / 2 * share * (0.8 + 0.2 * Math.sin(row / 2 + salt)))
    const middle = x + width / 2 + wander + Math.round(row * 0.5)
    box(brush, OLD_SNOW.shade, middle - half + 1, y + row + 1, half * 2, 1)
    box(brush, row < height * 0.6 ? OLD_SNOW.top : OLD_SNOW.face, middle - half, y + row, half * 2, 1)
  }
}

/** From the back to the front. The last is the one that the cable goes up. */
const PEAKS: readonly Peak[] = [{ x: -40, top: -262, half: 150 }, { x: 420, top: -268, half: 170 }, { x: 210, top: -286, half: 190 }, { x: 560, top: -226, half: 120 }, { x: 74, top: -212, half: 130 }, { x: 330, top: -204, half: 120 }, { x: 680, top: -296, half: 190 }]
/** Where the rock stops and the grass begins, further down. */
const grassAt = (x: number) => -96 + Math.sin(x / 53 + 2) * 20 + Math.sin(x / 19) * 7

/** From the sky down to the back of the decks. */
export function mountain(brush: Brush, left: number, top: number, width: number) {
  highSky(brush, left, top, width, 220)
  for (const [x, y, wide] of [[-60, -284, 70], [-20, -292, 40], [250, -270, 80], [300, -279, 44], [520, -290, 60]] as const) {
    oval(brush, '#DCEFF8', x, y, wide, 12)
    oval(brush, '#FFFFFF', x + 1, y - 1, wide - 5, 9)
  }
  PEAKS.forEach(one => peak(brush, one, -40, 0.42))
  for (const [x, y, wide, tall] of [[-70, -140, 34, 12], [130, -136, 40, 12], [262, -132, 30, 10], [486, -140, 44, 14], [640, -128, 34, 12]] as const)
    hollowOfSnow(brush, x, y, wide, tall, x)
  // A meadow, with its top edge going in and out of the rock.
  brush.save()
  brush.beginPath()
  for (let x = left; x < left + width; x++)
    brush.rect(x, Math.round(grassAt(x)), 1, 104 - Math.round(grassAt(x)))
  brush.clip()
  hillTurf(brush, left, -130, width, 234)
  brush.restore()
  for (let x = left; x < left + width; x++) {
    const from = Math.round(grassAt(x))
    box(brush, '#93D67D', x, from, 1, 2)
    if (scatter(Math.floor(x / 3), 4, 863) < 0.35)
      box(brush, '#93D67D', x, from - 2, 1, 2)
  }
  flowers(brush, -80, -60, 340, 110)
  flowers(brush, 300, -60, 230, 60)
  boulders(brush)
  pines(brush)
}

function boulders(brush: Brush) {
  for (const [x, y, wide, tall] of [[230, -44, 30, 18], [256, -34, 16, 10], [470, -20, 26, 16], [-60, -20, 24, 14], [690, -30, 40, 24], [106, -60, 20, 12], [532, -70, 18, 11]] as const) {
    oval(brush, 'rgba(32, 18, 58, 0.25)', x - 1, y + tall - 5, wide + 6, 7)
    oval(brush, PLUM, x, y, wide, tall)
    oval(brush, HIGH.rockShade, x + 1, y + 1, wide - 2, tall - 2)
    oval(brush, HIGH.rock, x + 1, y + 1, wide - 7, tall - 5)
    oval(brush, HIGH.rockLight, x + 3, y + 2, Math.round(wide * 0.45), Math.round(tall * 0.35))
    snowAlong(brush, x + 4, y + 2, wide - 9, 3)
  }
}

/** Fewer of them the higher you go, and shorter. */
function pines(brush: Brush) {
  for (const [x, feet] of [[-86, -66], [8, -70], [150, -58], [404, -62], [-52, 6], [36, -14], [176, 2], [214, 20], [-92, 40], [92, 10], [286, -22], [436, 10], [466, 40], [712, 6], [736, 60], [-24, 60], [226, 66], [676, 70]] as const)
    put(brush, paintPine(x % 4 === 0 ? 'green' : 'blue'), x, feet)
}

/** How far down the cliff goes before it is only haze. */
const cliffAt = (x: number) => 166 + Math.sin(x / 29) * 14 + Math.sin(x / 11 + 3) * 7 + scatter(Math.floor(x / 7), 1, 881) * 26 + scatter(Math.floor(x / 3), 1, 883) * 7

const HAZE = 'rgba(214, 236, 242, '

/** Underneath: fields the size of stamps, a river, a road that nobody up here has to go on, and a cow. */
export function valley(brush: Brush, left: number, top: number, width: number, bottom: number) {
  within(brush, left, top, width, bottom - top, () => {
    fields(brush, left, top, width, bottom - top)
    river(brush, left, width)
    village(brush)
    for (let down = 0; down < bottom - top; down += 4)
      box(brush, `${HAZE}${(0.5 - 0.3 * down / (bottom - top)).toFixed(3)})`, left, top + down, width, 4)
    cow(brush, 171, 322)
  })
}

const PATCHES = ['#8CC58C', '#7EBB86', '#9BCB88', '#86BF93', '#B4CF8C', '#8CC58C', '#C9CB8E', '#7EBB86']

/** Laid out by somebody walking, so nothing about them is square. */
function fields(brush: Brush, left: number, top: number, width: number, height: number) {
  const fieldAt = (x: number, y: number) => {
    const row = Math.floor((y + Math.sin(x / 61) * 9 + x * 0.12) / 25)
    return { row, column: Math.floor((x + y * 0.7 + Math.sin(y / 23) * 5 + scatter(row, 1, 867) * 60) / (44 + scatter(row, 2, 867) * 26)) }
  }
  for (let y = top; y < top + height; y += 2) {
    for (let x = left; x < left + width; x += 2) {
      const { row, column } = fieldAt(x, y)
      const [next, below] = [fieldAt(x + 2, y), fieldAt(x, y + 2)]
      const isHedge = next.column !== column || next.row !== row || below.row !== row || below.column !== column
      box(brush, isHedge ? '#5B9A78' : pick(PATCHES, column, row, 869), x, y, 2, 2)
      if (!isHedge && pick([0, 0, 1], column, row, 871) === 1 && (y + Math.floor(x / 8)) % 6 === 0)
        box(brush, '#86BF93', x, y, 2, 1)
    }
  }
  // Trees, no bigger than peas.
  sprinkle(left, top, width, height, { every: 21, chance: 0.5, salt: 879 }, (x, y, roll) => {
    for (let tree = 0; tree < 1 + roll * 4; tree++) {
      box(brush, '#2A6154', x + tree * 4, y + tree % 2 + 1, 4, 3)
      box(brush, '#34735F', x + tree * 4, y + tree % 2, 3, 3)
    }
  })
}

function river(brush: Brush, left: number, width: number) {
  for (let x = left; x < left + width; x++) {
    const y = Math.round(368 + Math.sin(x / 47) * 16 + Math.sin(x / 19) * 5)
    box(brush, '#4FA3C6', x, y, 1, 7)
    box(brush, x % 9 < 4 ? '#BFE4EE' : '#6DB7D2', x, y + 1, 1, 1)
  }
  line(brush, '#D8CDB4', left, 344, 240, 330, 2)
  line(brush, '#D8CDB4', 240, 330, 520, 356, 2)
  line(brush, '#D8CDB4', 520, 356, left + width, 332, 2)
}

/** Somewhere that is quite flat. They have never known the pleasure of a level cup of tea. */
function village(brush: Brush) {
  for (const [x, y, wide, roof] of [[552, 336, 11, '#C4603C'], [568, 330, 9, '#5A5280'], [582, 340, 12, '#C4603C'], [600, 332, 9, '#B23F3A'], [560, 346, 9, '#C4603C']] as const) {
    box(brush, '#FFF3DC', x, y, wide, 6)
    box(brush, roof, x - 1, y - 4, wide + 2, 4)
    box(brush, '#5F7FA0', x + 3, y + 2, 2, 2)
  }
  box(brush, '#DAD2CC', 576, 318, 5, 12)
  for (let row = 0; row < 6; row++)
    box(brush, '#5A5280', 578 - Math.floor(row / 2), 312 + row, 1 + Math.floor(row / 2) * 2, 1)
}

/** Black and white, and looking up. In winter somebody down there puts a coat on it. */
function cow(brush: Brush, x: number, y: number) {
  box(brush, 'rgba(32, 18, 58, 0.3)', x - 1, y + 6, 12, 2)
  box(brush, '#FFFDF4', x, y, 9, 5)
  box(brush, PLUM, x + 1, y, 3, 3)
  box(brush, PLUM, x + 6, y + 2, 2, 3)
  for (const leg of [1, 7])
    box(brush, PLUM, x + leg, y + 5, 1, 2)
  box(brush, '#FFFDF4', x + 8, y - 3, 4, 4)
  box(brush, PLUM, x + 8, y - 4, 1, 2)
  box(brush, PLUM, x + 11, y - 4, 1, 2)
  box(brush, '#F093B4', x + 9, y - 2, 2, 1)
}

/** The edge that the decks stick out from. Between them you can see all the way down. */
export function cliff(brush: Brush, left: number, width: number) {
  for (let x = left; x < left + width; x++) {
    const bottom = Math.round(cliffAt(x))
    const wander = Math.sin(x / 31) * 8 + Math.sin(x / 12) * 4
    const slab = ((x + wander) % 30 + 30) % 30
    box(brush, slab < 8 ? HIGH.rockLight : slab < 19 ? HIGH.rock : slab < 26 ? HIGH.rockShade : HIGH.rockDark, x, 92, 1, bottom - 92)
    // It goes off into the haze a bit at a time.
    for (let down = 100; down < bottom; down += 6)
      box(brush, `${HAZE}${Math.max(0, (down - 110) / 100).toFixed(3)})`, x, down, 1, Math.min(6, bottom - down))
    box(brush, scatter(x, 1, 873) < 0.4 ? '#93D67D' : '#5FA952', x, 90, 1, 5 + Math.floor(scatter(Math.floor(x / 3), 2, 873) * 5))
  }
}

/** A cloud below you, 96 by 30, or 60 by 20. It has a shadow a long way under it. */
export function lowCloud(brush: Brush, x: number, y: number, isBig: boolean) {
  const puffs = isBig ? [[0, 12, 48, 15], [20, 4, 42, 20], [48, 9, 48, 17]] as const : [[0, 7, 30, 11], [16, 2, 30, 14], [34, 7, 26, 10]] as const
  for (const [across, down, wide, tall] of puffs)
    oval(brush, '#CFE2EE', x + across, y + down + 2, wide, tall)
  for (const [across, down, wide, tall] of puffs)
    oval(brush, '#F4FAFD', x + across + 1, y + down, wide - 3, tall - 1)
  for (const [across, down, wide] of puffs)
    oval(brush, '#FFFFFF', x + across + 4, y + down, Math.round(wide * 0.6), 5)
}
