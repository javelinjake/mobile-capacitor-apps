import type { CocoaLeft, Light, Save, Tile } from '@ld/little-fixing-core'
import type { Glow } from '../art/light'
import type { Area } from '../camera'
import type { Sight } from '@/game/crossing'

/** What a picture can look at to decide how it looks, sixty times a second. Keep what you do with it cheap. */
export interface Moment {
  save: Save
  /** Seconds, for anything that loops. */
  now: number
  /** Reduced motion, or "Steady lights": nothing bobs, laps, flickers or flashes. Loops stay on their first look. */
  isCalm: boolean
  /** How far the lamps are lit, from 0 by day to 1 at night. */
  lamps: number
  /** The tile you are on. */
  you: Tile
  /** How far the ferry at Nether Creak is from where it is tied up, in art pixels. Left out, it is tied up. */
  ferry?: { x: number, y: number }
  /** What is going by on the pond there while you are on it. */
  sight?: Sight | null
  /** How far over Great Wobbling is, from -1 for left to 1 for right, while it is on its way there. Left out, it has got there. */
  lean?: number
  /** Where its cable car is, in art pixels from the dock, how far that is tipped, from -1 to 1, and what is left in the cup on its rail, when there is one. Left out, it is at the dock. */
  car?: { x: number, y: number, tilt: number, cocoa?: CocoaLeft }
}

/** Something that stands on the ground: you can be in front of it or behind it. Positions are in art pixels, with the map's first tile at 0, 0. */
export interface Sprite {
  /** Its own in this place. */
  name: string
  /** Its left edge, and where it touches the ground. Everything is drawn in the order of its feet. */
  x: number
  feet: number
  /** Its pictures by name, or something that paints one from its name. Each is painted the first time it is wanted. */
  looks: Record<string, () => HTMLCanvasElement> | ((look: string) => HTMLCanvasElement)
  /** Sprites with the same sheet share their pictures: ten street lamps are painted once. */
  sheet?: string
  /** Which picture to show, or null for none. Left out, it is always the first one. */
  now?: (moment: Moment) => string | null
  /** The part it shows, broken and mended. It squashes, and dust flies, as the part goes in. */
  part?: string
  /** Where what is wrong with it is drawn, when the middle of it is behind something else. */
  mark?: { x: number, y: number }
  /** Not the broken thing itself, but what goes when it does: its light, its steam, its tune. It breaks again if this part cracks. */
  breaksWith?: string
  /**
   * How it looks while that part is cracked. Left out, it goes back to how it was before the part went in. Say it for a door
   * that has to stay open, or something that still runs.
   */
  cracked?: (moment: Moment) => string | null
  /** `floor` is under everybody's feet, `over` is above everybody's head: a roof, a treetop, bunting. */
  layer?: 'floor' | 'over'
  /** Shines through the dark, as much as the lamps are lit: a window, a screen. */
  isLit?: boolean
  /** How see-through it is, from 0 to 1. */
  alpha?: (moment: Moment) => number
  /** Moved by this much, in whole art pixels: a boat on the swell, a tram. */
  at?: (moment: Moment) => { x: number, y: number }
}

export interface Place {
  /** The ground and everything that never changes. */
  paint: () => HTMLCanvasElement
  /** Where the picture's top left goes, with the map's first tile at 0, 0, and its size. */
  picture: { x: number, y: number, width: number, height: number }
  /** What the camera may show. */
  bounds: Area
  /** The way out is along the bottom, so it has to clear the words there when the phone is sideways. */
  hasWayOutBelow?: boolean
  sprites: Sprite[]
  /** Spots of the map that are a seat with something in front of it: how much higher whoever is there is drawn, in art pixels. It can change with the save. */
  seats?: Record<string, number | ((save: Save) => number)>
  /** Pools of lamplight, in the picture's own pixels. */
  glows: (Glow & { when?: (save: Save) => boolean, breaksWith?: string })[]
  /** Laid over the dark from the picture's top left: the glass of whatever is lit. */
  paintLit?: () => HTMLCanvasElement
  /** Its own light instead of the time of day's: a works with its lamps out. */
  light?: (save: Save, outside: Light) => Light
  /** When all of it is shaking, by a pixel. Never with things calm. */
  shakes?: (save: Save) => boolean
}

/** Takes turns between looks, `seconds` each. Still when things should be calm. */
export function takeTurns({ now, isCalm }: Pick<Moment, 'now' | 'isCalm'>, looks: number, seconds: number): number {
  return isCalm ? 0 : Math.floor(now / seconds) % looks
}

/** The usual pair for a broken thing: `broken` until its part is in, then `mended`. */
export const untilMended = (part: string) => ({ save }: Pick<Moment, 'save'>) => save.fitted[part] ? 'mended' : 'broken'
