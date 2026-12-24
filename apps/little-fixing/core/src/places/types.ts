import type { Direction, Tile } from '../rules/walk'

/** Somewhere you can walk about: your bedroom, the kitchen under it, and the garden. All of it is the area the rules call `home`. */
export type RoomId = 'room' | 'kitchen' | 'garden'
export type ThingId = 'printer' | 'pegboard' | 'bed' | 'lamp' | 'plant' | 'parcel' | 'kettle' | 'table' | 'wellies' | 'gate' | 'bex' | 'sign' | 'cat' | 'butt' | 'beans' | 'street-lamp'

export interface Thing {
  id: ThingId
  /** The tiles it fills. You stand next to one of them to use it. */
  at: Tile[]
  /** Extra tiles that count as a tap on it: the part of the picture that stands above its tiles. */
  tap?: Tile[]
}

export interface Door {
  /** The tile you step into to go through. */
  at: Tile
  /** Extra tiles that count as a tap on it. */
  tap?: Tile[]
  /** Where you come out, or `street` for the way to a place that is not built yet. */
  to: { room: RoomId, at: Tile, facing: Direction } | 'street'
}

export interface Room {
  id: RoomId
  width: number
  height: number
  /** One string a row: `#` cannot be walked on. */
  blocked: string[]
  things: Thing[]
  doors: Door[]
  /** Where Bex stands when she is here. */
  bex: Tile
}
