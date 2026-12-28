import type { Beach } from '../rules/beach'
import type { PlanId } from '../rules/plan-list'
import type { AreaId, BenchId, PlaceId, Save, Seller, Village, VillageId } from '../rules/types'
import type { Direction, Tile } from '../rules/walk'
import type { When } from '../story/when'

/** Everywhere you can walk about. An area of the rules is one of these, or an outside and its insides. */
export type RoomId
  = | 'bedroom' | 'bathroom' | 'kitchen' | 'garden' | 'garage'
    | 'street' | 'post-office' | 'cafe' | 'cottage' | 'flats' | 'shop'
    | 'harbour' | 'chandlery'
    | 'tideline' | 'sandbank'
    | 'allotments'
    | 'station' | 'tram'
    | 'pier' | 'arcade'
    | 'works'
    | 'observatory' | 'dome'
    | 'lighthouse' | 'lens-room'
    | 'railcar'
    | 'much-rattling' | 'tea-room' | 'clock-tower'
    | 'nether-creak' | 'mill' | 'ferry-house'
    | 'great-wobbling' | 'spirit-level' | 'top-station'

/**
 * What a thing says once a part is fitted: at once, or from the `nextDay` when it is about what people have done since.
 * `says` has to be true in the minute it can first be read.
 */
export interface Later {
  after: string
  nextDay?: true
  says: string[]
}

/** What a thing says in some months or under some skies, in place of what it says the rest of the time. */
export interface Instead {
  when: When
  says: string[]
}

/** What pressing A on a thing does. */
export type Use
  /**
   * Says something, something else later, where the last one that counts wins, and until then something else `instead` in
   * some months, where the first does. `label` is "Look at the lamp".
   */
  = | { kind: 'look', label: string, says: string[], later?: Later[], instead?: Instead[] }
  /** The broken thing itself: measure it, fit it, look at it. Its words are in `story/parts.ts`. */
    | { kind: 'part', part: string }
  /** One of your printers. Only there while you work in this room and have that many. */
    | { kind: 'printer', slot: number }
  /** Where finished prints wait, by your printers. */
    | { kind: 'shelf' }
    | { kind: 'bench', bench: BenchId }
  /** Somewhere to buy things. Pat's takes parcels as well. */
    | { kind: 'counter', seller: Seller }
  /** A bigger place to work, with its price on it. Gone once it is yours. */
    | { kind: 'for-sale', place: PlaceId }
  /** Something to look at or pick up for a side quest, by the quest it is in. */
    | { kind: 'quest', quest: string }
  /** Something put out for a big day, by the day it is for and its own id in that day’s set-up. */
    | { kind: 'big-day', day: string, thing: string }
    | { kind: 'bed' } | { kind: 'pegboard' } | { kind: 'tram-stop' } | { kind: 'railcar' }
  /** A landing stage, and the way in on the other side of the water: over there in the boat, without leaving the room. */
    | { kind: 'ferry', to: string }
  /** Yours. The one on the pier, unless it says which village it is in. */
    | { kind: 'stall', village?: VillageId | 'street' }
  /** The shelf in your bedroom, and the window of the post office: you choose what goes in them. */
    | { kind: 'home-shelf' } | { kind: 'pats-window' }
  /** The notice board, once people have started pinning cards to it. */
    | { kind: 'board' }
  /** Filament that came by van. Gone once every parcel is open. */
    | { kind: 'delivery' }
  /** Somewhere the tide leaves things. There only while something is lying on it. */
    | { kind: 'washed-up', beach: Beach, spot: number }
  /** Dov’s belt, and the tubs you sort the beach into. */
    | { kind: 'sorting' }
  /** Something broken that somebody has put out, by a door or in the skip, and the bench in your room where it comes to bits. */
    | { kind: 'kerb', from: 'kerb' | 'skip' } | { kind: 'workbench' }
  /** Inside the front door, where letters come. And the light across the water, out of the lens room window. */
    | { kind: 'mat' } | { kind: 'light' }
  /** In your room: the tin with the puzzle of the day in it, and the postcards on the wall. */
    | { kind: 'tin' } | { kind: 'postcards' }
  /** The board of village plans in the post office, and the place where each of them goes up. */
    | { kind: 'plans' } | { kind: 'plan', plan: PlanId }
  /** Something small, there for the day, from January to March. `spot` says which, when there are a few. */
    | { kind: 'small', thing: string, spot: number }
  /** Pat’s map of everywhere that has written to you, and where a printer for one of them is paid for. */
    | { kind: 'far-map' }

export interface Thing {
  /** Its own in this room. */
  id: string
  /** The tiles it fills. You cannot walk on them, and you stand beside one to use it. */
  at: Tile[]
  /** Extra tiles that count as a tap on it: the part of the picture that stands above its tiles. */
  tap?: Tile[]
  use: Use
  /** Once this part is fitted you can walk through it: a gate. */
  clearedBy?: string
  /** There only while this is so. */
  when?: (save: Save) => boolean
}

/** Why a way through is shut: something to say, the ticket to offer, or a place to buy. */
export type Shut = { says: string[] } | { offers: 'ticket' } | { buys: PlaceId }

export interface Door {
  /** The tiles you step into to go through. They can be off the edge of the map. */
  at: Tile[]
  /** Extra tiles that count as a tap on it. */
  tap?: Tile[]
  to: { room: RoomId, entrance: string }
  /** What it is, for the screen reader and the map: "The post office". */
  name: string
  /** What it is until you buy it, when that is not the same: "The empty shop". */
  forSale?: string
  /** You do not walk through this one, you are carried: the cable car, and which way it goes. */
  rides?: 'up' | 'down'
  shut?: (save: Save) => Shut | null
  /** There only while this is so: until then it is a bit of hedge, or the sea. */
  when?: (save: Save) => boolean
}

/** Where somebody stands, and which way they look. */
export interface Standing {
  at: Tile
  facing: Direction
}

export interface Room {
  id: RoomId
  area: AreaId
  /** "The high street", for the screen reader. */
  name: string
  /** Under the sky: daylight comes and goes, and you can ride the bike. */
  outside: boolean
  width: number
  height: number
  /**
   * One string a row, one letter a tile. `#` cannot be walked on. Anything else can, and says what it sounds like: `.` is
   * a floor indoors and a path outside, `,` grass, `=` planks, `:` a path, `;` a floor and `~` sand.
   */
  map: string[]
  things: Thing[]
  /** The tiles of a counter, that whoever is behind it can be talked to over. */
  counters?: Tile[]
  doors: Door[]
  /** Where you come in, by where you came from. */
  entrances: Record<string, Standing>
  /** Where people stand, by name. `people.ts` says who, and when. */
  spots: Record<string, Standing>
}

/** Where somebody is from a time of day, for as long as `when` is so. */
export interface Stay {
  /** Village minutes since midnight. */
  from: number
  room: RoomId
  spot: string
  /** Somebody who does not stand still all day: the spots they go round, ten village minutes at each. */
  paces?: readonly string[]
  when?: (save: Save, village: Village) => boolean
}

/** A rectangle of tiles, row by row. */
export function tiles(x: number, y: number, width = 1, height = 1): Tile[] {
  return Array.from({ length: width * height }, (_, index) => ({ x: x + index % width, y: y + Math.floor(index / width) }))
}
