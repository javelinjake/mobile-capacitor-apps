import type { Cell } from '@ld/utils/grid/shapes'
import type { PlayerId } from '../../types'

/** Something to pack, and the squares it takes up in its usual way round. */
export interface BootItem {
  id: string
  name: string
  cells: Cell[]
}

export interface BootContent {
  items: BootItem[]
}

/** Where an item sits: its top-left square and how many quarter turns clockwise. */
export interface BootPosition {
  x: number
  y: number
  rotation: number
}

export interface PackedItem {
  itemId: string
  /** Null for the two things already in the boot. */
  packedBy: PlayerId | null
  /** Null for the two things already in the boot. */
  pass: number | null
  position: BootPosition
}

/** An item that was not placed in time. */
export interface DroppedItem {
  itemId: string
  packedBy: PlayerId
  pass: number
}

/** One car's boot. Boot `i` belongs to player `i`, and on pass `p` it is packed by player `i + p`. */
export interface Boot {
  id: string
  ownerId: PlayerId
  packed: PackedItem[]
  dropped: DroppedItem[]
}

export interface BootVerdict {
  bootId: string
  /** Nothing pokes out above the lid. */
  shut: boolean
  /** Points this boot earned each of its packers. */
  gained: Record<PlayerId, number>
}

export interface BootState {
  kind: 'boot'
  players: PlayerId[]
  phase: 'intro' | 'pack' | 'reveal' | 'results'
  pass: number
  passes: number
  boots: Boot[]
  /** Every item in this game, dealt from the content at the start. */
  items: BootItem[]
  /** The item each boot is handed, by pass then boot. Dealt at the start. */
  handed: string[][]
  /** Who has placed their item this pass. */
  placed: PlayerId[]
  revealIndex: number
  deadlineAt: number
  /** Filled in when the packing is over. */
  verdicts: BootVerdict[]
  scores: Record<PlayerId, number>
  /** Items each player got fully below the lid, for a tie-break. */
  below: Record<PlayerId, number>
}

export interface BootRank {
  playerId: PlayerId
  rank: number
  score: number
  below: number
}

export interface PackedItemView extends PackedItem {
  name: string
  /** The item's squares in its usual way round. */
  cells: Cell[]
}

export interface BootBootView {
  id: string
  ownerId: PlayerId
  packed: PackedItemView[]
  dropped: (DroppedItem & { name: string, cells: Cell[] })[]
  /** Who is packing it this pass. */
  packerId: PlayerId | null
}

export interface BootView {
  kind: 'boot'
  phase: BootState['phase']
  players: PlayerId[]
  pass: number
  passes: number
  grid: { width: number, height: number }
  /** Rows above this one are above the lid. */
  lidRow: number
  boots: BootBootView[]
  /** What this viewer is packing now, and into whose boot. */
  yourJob: { bootId: string, item: BootItem } | null
  placed: PlayerId[]
  deadlineAt: number
  revealIndex: number
  /** Shown from the reveal on: each boot as far as the reveal has got. */
  verdicts: BootVerdict[]
  scores: Record<PlayerId, number>
  ranking: BootRank[]
}
