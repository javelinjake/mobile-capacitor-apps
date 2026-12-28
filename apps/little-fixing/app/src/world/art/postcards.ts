import { box, picture } from './paint'

/**
 * The front of a postcard, one for each place that writes to you, 24 by 16. Each is what is behind it from the top down, and
 * then boxes on top of that, so another place is a few more lines.
 */

type Box = readonly [colour: string, x: number, y: number, width: number, height: number]
interface View {
  /** Colour, and how many rows of it. */
  behind: readonly (readonly [colour: string, rows: number])[]
  boxes: readonly Box[]
}

const [WIDE, HIGH] = [24, 16]
const [SKY, DUSK, NIGHT, SEA, DEEP] = ['#BFE6F7', '#F6A8C6', '#33456E', '#4F8FCB', '#33669B']
const [SNOW, SAND, GRASS, LEAF, DARK] = ['#FFF3DC', '#EBCB7A', '#7FD48E', '#2F8A57', '#2A1F3D']
const [RED, CLAY, WOOD, BROWN, GOLD, STONE, SHADE] = ['#E8604E', '#B23F3A', '#C46A50', '#8A5A3C', '#FFD34D', '#A9B4C0', '#7D74A8']

/** A dot for each of these, for stars and lamps and sheep. */
const dots = (colour: string, ...at: (readonly [number, number])[]): Box[] => at.map(([x, y]) => [colour, x, y, 1, 1])
/** Something with a point at the top: a roof, a tent, a mountain. */
const peak = (colour: string, middle: number, top: number, rows: number): Box[] => Array.from({ length: rows }, (_, row) => [colour, middle - row, top + row, row * 2 + 1, 1])

const VIEWS: Record<string, View> = {
  'ferry': { behind: [[SKY, 9], [SEA, 4], [DEEP, 3]], boxes: [['#FFFFFF', 3, 2, 5, 1], [RED, 5, 9, 14, 2], [RED, 6, 11, 12, 1], [SNOW, 8, 6, 8, 3], [DARK, 9, 7, 1, 1], [DARK, 11, 7, 1, 1], [DARK, 13, 7, 1, 1], [GOLD, 11, 3, 2, 3]] },
  'mountain-hut': { behind: [[SKY, 13], [GRASS, 3]], boxes: [...peak(SHADE, 7, 2, 11), ...peak(SNOW, 7, 2, 4), ...peak(STONE, 18, 5, 8), ...peak(SNOW, 18, 5, 2), [BROWN, 11, 10, 6, 4], [CLAY, 10, 9, 8, 1], [GOLD, 13, 11, 1, 1]] },
  'bakery': { behind: [['#FFE09A', 11], [WOOD, 5]], boxes: [['#C98622', 2, 6, 9, 5], ['#F2B53A', 3, 5, 7, 5], ['#FFE09A', 5, 5, 1, 4], ['#FFE09A', 8, 5, 1, 4], ['#C98622', 13, 7, 4, 4], ['#F2B53A', 13, 6, 4, 3], ['#C98622', 18, 7, 4, 4], ['#F2B53A', 18, 6, 4, 3], [SNOW, 0, 11, 24, 1]] },
  'night-buses': { behind: [[NIGHT, 12], [DARK, 4]], boxes: [...dots(SNOW, [2, 2], [8, 1], [15, 3], [21, 1]), [RED, 4, 4, 16, 9], [GOLD, 5, 5, 3, 2], [GOLD, 9, 5, 3, 2], [GOLD, 13, 5, 3, 2], [GOLD, 5, 9, 3, 2], [GOLD, 9, 9, 3, 2], [SNOW, 17, 5, 2, 2], [STONE, 6, 12, 3, 2], [STONE, 15, 12, 3, 2]] },
  'olive-press': { behind: [['#FFE09A', 9], [SAND, 7]], boxes: [[RED, 18, 2, 3, 3], [BROWN, 7, 8, 2, 5], [LEAF, 3, 3, 10, 5], [GRASS, 4, 2, 7, 3], ...dots(DARK, [5, 5], [8, 6], [11, 4], [6, 7]), [SNOW, 15, 8, 6, 5], [CLAY, 14, 7, 8, 1], [BROWN, 17, 10, 2, 3]] },
  'library-van': { behind: [[SKY, 10], [GRASS, 3], [STONE, 3]], boxes: [[LEAF, 0, 8, 24, 2], ['#1FA39A', 4, 5, 15, 7], [SNOW, 6, 6, 8, 4], [RED, 7, 6, 1, 4], [GOLD, 9, 6, 1, 4], [SEA, 11, 6, 1, 4], [SKY, 16, 6, 3, 3], [DARK, 6, 12, 3, 2], [DARK, 15, 12, 3, 2]] },
  'weather-station': { behind: [['#D3EEF6', 11], [SNOW, 5]], boxes: [[RED, 9, 8, 8, 4], [SNOW, 9, 7, 8, 1], [GOLD, 11, 9, 2, 2], [STONE, 19, 3, 1, 9], [DARK, 17, 3, 5, 1], [RED, 17, 2, 2, 1], [RED, 4, 1, 3, 3], [STONE, 5, 4, 1, 4]] },
  'puppet-theatre': { behind: [[NIGHT, 13], [WOOD, 3]], boxes: [[RED, 0, 0, 24, 3], [GOLD, 0, 3, 24, 1], [RED, 0, 3, 4, 10], [RED, 20, 3, 4, 10], [CLAY, 3, 3, 1, 10], [CLAY, 20, 3, 1, 10], [SNOW, 8, 4, 1, 3], [SNOW, 15, 4, 1, 3], [LEAF, 7, 7, 3, 4], [GRASS, 7, 6, 4, 2], [SHADE, 14, 7, 3, 4], ['#F6A8C6', 14, 5, 3, 2]] },
  'lock': { behind: [[SKY, 7], [GRASS, 4], [SEA, 5]], boxes: [[SNOW, 2, 3, 7, 6], [CLAY, 1, 2, 9, 1], [BROWN, 4, 6, 2, 3], [BROWN, 14, 7, 1, 9], [BROWN, 10, 7, 11, 1], [DARK, 14, 11, 10, 1], [GOLD, 18, 12, 3, 1], [GOLD, 20, 11, 1, 1]] },
  'sheep-station': { behind: [['#FFA765', 7], [CLAY, 1], [WOOD, 8]], boxes: [[GOLD, 17, 2, 4, 4], ...([[3, 9], [9, 11], [15, 9], [18, 12]] as const).flatMap(([x, y]): Box[] => [[SNOW, x, y, 4, 2], [DARK, x + 4, y, 1, 1], [DARK, x, y + 2, 1, 1], [DARK, x + 3, y + 2, 1, 1]])] },
  'village-hall': { behind: [[SKY, 12], [GRASS, 4]], boxes: [['#E2B07A', 4, 7, 16, 6], ...peak(CLAY, 12, 2, 5), [CLAY, 3, 6, 18, 1], [BROWN, 11, 9, 3, 4], [SNOW, 6, 9, 3, 2], [SNOW, 16, 9, 3, 2], ...dots(RED, [1, 4], [22, 5]), ...dots(GOLD, [2, 5], [21, 4])] },
  'tea-garden': { behind: [['#EAF6E8', 5], [LEAF, 3], [GRASS, 2], [LEAF, 3], [GRASS, 3]], boxes: [['#FFFFFF', 2, 4, 9, 2], ['#FFFFFF', 12, 7, 10, 1], [SNOW, 14, 3, 5, 3], [CLAY, 13, 2, 7, 1], ...dots(RED, [5, 9], [9, 12], [17, 11]), ...dots(SNOW, [5, 10], [9, 13], [17, 12])] },
  'signal-box': { behind: [[SKY, 12], [STONE, 4]], boxes: [[BROWN, 4, 7, 8, 6], [SNOW, 3, 3, 10, 4], [NIGHT, 4, 4, 3, 2], [NIGHT, 9, 4, 3, 2], [CLAY, 2, 2, 12, 1], [DARK, 18, 2, 1, 11], [RED, 19, 3, 4, 2], [BROWN, 0, 14, 24, 1]] },
  'observatory': { behind: [[NIGHT, 11], ['#4B6BE0', 1], [SHADE, 4]], boxes: [...dots(SNOW, [2, 2], [5, 6], [9, 1], [18, 2], [21, 6], [22, 3], [3, 9]), [GOLD, 19, 4, 2, 1], [SNOW, 8, 7, 9, 6], [SNOW, 9, 5, 7, 2], [SNOW, 11, 4, 3, 1], [DARK, 13, 5, 1, 4], [STONE, 8, 9, 9, 1]] },
  'fish-market': { behind: [[SKY, 7], [SEA, 3], [BROWN, 6]], boxes: [[RED, 2, 2, 5, 6], [GOLD, 8, 3, 5, 5], [SNOW, 14, 2, 5, 6], [SEA, 20, 3, 4, 5], [DARK, 4, 5, 1, 3], [DARK, 10, 5, 1, 3], [DARK, 16, 5, 1, 3], [STONE, 6, 11, 9, 3], [STONE, 15, 10, 2, 5], [DARK, 8, 12, 1, 1]] },
  'cheese-cave': { behind: [[DARK, 4], ['#5B3726', 9], [DARK, 3]], boxes: [[BROWN, 1, 7, 22, 1], [BROWN, 1, 13, 22, 1], [GOLD, 2, 4, 5, 3], [GOLD, 9, 4, 5, 3], [SAND, 16, 4, 5, 3], [SAND, 2, 10, 5, 3], [GOLD, 9, 10, 5, 3], ...dots(BROWN, [4, 5], [10, 5], [12, 11]), [SNOW, 18, 10, 2, 3], ['#FFA765', 18, 8, 2, 2]] },
  'bell-tower': { behind: [[SKY, 12], [GRASS, 4]], boxes: [[STONE, 8, 3, 8, 11], [SHADE, 14, 3, 2, 11], [STONE, 8, 1, 2, 2], [STONE, 11, 1, 2, 2], [SHADE, 14, 1, 2, 2], [DARK, 10, 5, 4, 4], [GOLD, 11, 5, 2, 3], [GOLD, 10, 7, 4, 1], [BROWN, 11, 11, 2, 3], ...dots(DARK, [3, 4], [5, 3], [20, 5])] },
  'hotel': { behind: [[DUSK, 9], [SEA, 3], [SAND, 4]], boxes: [[SNOW, 3, 3, 14, 10], [STONE, 3, 3, 14, 1], ...[5, 8, 11, 14].flatMap((x): Box[] => [[SEA, x, 5, 1, 2], [SEA, x, 8, 1, 2]]), [CLAY, 9, 11, 2, 2], [GOLD, 7, 1, 6, 1], [RED, 19, 11, 4, 1], [BROWN, 20, 12, 1, 3]] },
  'desert-post': { behind: [['#FFE09A', 8], ['#F2B53A', 3], [SAND, 5]], boxes: [[SNOW, 13, 5, 8, 6], [RED, 15, 7, 2, 4], [SNOW, 15, 8, 2, 1], [LEAF, 3, 3, 5, 1], [LEAF, 2, 4, 2, 1], [LEAF, 7, 4, 2, 1], [BROWN, 5, 4, 1, 8], [BROWN, 7, 11, 4, 2], [BROWN, 8, 10, 2, 1], [BROWN, 11, 9, 1, 3], [BROWN, 7, 13, 1, 2], [BROWN, 10, 13, 1, 2]] },
  'lighthouse': { behind: [[NIGHT, 11], [DEEP, 5]], boxes: [['#FFE09A', 0, 3, 10, 2], ['#FFE09A', 14, 3, 10, 2], [SNOW, 10, 5, 4, 8], [RED, 10, 7, 4, 2], [RED, 10, 11, 4, 2], [GOLD, 11, 2, 2, 3], [RED, 10, 1, 4, 1], [STONE, 6, 13, 12, 2]] },
  'school': { behind: [[SKY, 9], [SEA, 3], [GRASS, 4]], boxes: [[RED, 8, 6, 10, 7], [CLAY, 7, 5, 12, 1], [SNOW, 12, 2, 2, 3], [GOLD, 12, 3, 2, 1], [SNOW, 9, 8, 2, 2], [SNOW, 15, 8, 2, 2], [BROWN, 12, 9, 2, 4], ...dots(GOLD, [2, 13], [4, 14], [6, 13]), ...dots(SEA, [20, 13], [22, 14])] },
  'botanic-garden': { behind: [[SKY, 13], [GRASS, 3]], boxes: [['#EAF6E8', 3, 5, 18, 8], ['#EAF6E8', 7, 2, 10, 3], ...[3, 7, 12, 16, 20].map((x): Box => ['#48BDAA', x, 5, 1, 8]), ['#48BDAA', 3, 5, 18, 1], [LEAF, 9, 7, 3, 6], [LEAF, 5, 10, 2, 3], [LEAF, 14, 8, 2, 5], ['#F6A8C6', 9, 6, 3, 2], [GOLD, 10, 6, 1, 1]] },
  'ice-rink': { behind: [[NIGHT, 5], [SHADE, 2], ['#D3EEF6', 9]], boxes: [...dots(GOLD, [2, 2], [6, 3], [10, 2], [14, 3], [18, 2], [22, 3]), [RED, 6, 6, 3, 3], [DARK, 6, 9, 1, 2], [DARK, 9, 9, 1, 2], ['#E2B07A', 7, 4, 2, 2], [LEAF, 15, 11, 4, 2], ['#E2B07A', 19, 11, 2, 2], [DARK, 13, 10, 2, 1], [SKY, 3, 13, 8, 1]] },
  'balloon-field': { behind: [[SKY, 12], [GRASS, 4]], boxes: [[RED, 4, 1, 7, 5], [GOLD, 6, 1, 3, 5], [RED, 5, 6, 5, 1], [BROWN, 6, 9, 3, 2], [DARK, 6, 7, 1, 2], [DARK, 8, 7, 1, 2], ['#1FA39A', 15, 4, 5, 4], [SNOW, 17, 4, 1, 4], [BROWN, 17, 10, 1, 1], [LEAF, 0, 11, 24, 1]] },
}

export const POSTCARD = { width: WIDE, height: HIGH }
export const isPainted = (place: string): boolean => Object.hasOwn(VIEWS, place)

const painted = new Map<string, HTMLCanvasElement>()
const urls = new Map<string, string>()

/** The picture by itself. A place nobody has painted is only a sky. */
export function paintPostcard(place: string): HTMLCanvasElement {
  const { behind, boxes } = VIEWS[place] ?? { behind: [[SKY, HIGH] as const], boxes: [] }
  const known = painted.get(place) ?? picture(WIDE, HIGH, (brush) => {
    let from = 0
    for (const [colour, rows] of behind) {
      box(brush, colour, 0, from, WIDE, rows)
      from += rows
    }
    for (const one of boxes)
      box(brush, ...one)
  })
  painted.set(place, known)
  return known
}

/** The same as a picture address, for an `img`. */
export function postcardUrl(place: string): string {
  const url = urls.get(place) ?? paintPostcard(place).toDataURL()
  urls.set(place, url)
  return url
}
