import type { BenchId, Block, FinishId, Mistake, PlasticId, SkillId, Who } from './id-types'

/** Prints and what they go in: a plate, a printer, a box, a parcel, a card on the board, and a line of the day’s takings. */

export interface Print {
  /** A part, or one of the everyday things. */
  part: string
  plastic: PlasticId
  /** The box it goes in, by id, `stall` for the Saturday box, or `big-day`. Nothing when it is for whoever asked. */
  for?: string
  /** The workbench it is waiting on. Nothing when it is by your own printers. */
  bench?: BenchId
  /** The printer that made it, while it is still lying on it. Nothing once that has started something else, or a print from before the game kept this. */
  printer?: string
  /** What it asked of you at the bench. Not there when it asked nothing. */
  skills?: SkillId[]
  /** Everything it asked of you at the bench was right. */
  isNeat?: true
  /** What went wrong at the bench. It shows once it is fitted. */
  mistake?: Mistake
  /** Printed standing on props, which you peel off as you pick it up. */
  hasProps?: true
  finish?: FinishId
  /** In your own filament from the beach, on a day it came out lumpy. It works the same, and looks it. */
  isLumpy?: true
}

/** A parcel, on its way or on your step. It waits there as long as it takes. */
export interface Delivery {
  id: string
  /** The morning it comes. */
  day: number
  /** The minute of that day, when it is not first thing. */
  minute?: number
  spools: Partial<Record<PlasticId, number>>
  finishes?: Partial<Record<FinishId, number>>
}

/** A card pinned to the notice board. */
export interface Card {
  id: string
  who: Who
  item: string
  count: number
  finish?: FinishId
  /** The day it went up. */
  day: number
  pays: number
  /** Which ending it was written with. */
  note: number
}

/** A mended thing: the day, what in, how many pieces of it, and how it came out. */
export interface Fitted {
  day: number
  plastic: PlasticId
  pieces: number
  isNeat?: true
  mistake?: Mistake
  /** Something from the jar went in, so the wrong plastic will do. The next one to go in starts again without. */
  isSteady?: true
}

/** One thing on a plate: what, whose, where its near left corner is, and the way round it has been turned. */
export interface OnPlate {
  item: string
  /** As it is for a print: a box, the stall, or nothing for whoever asked. */
  for?: string
  x: number
  y: number
  block: Block
}

/** A plateful you have laid out, waiting for a printer. Everything on it is in the one plastic. */
export interface Plate {
  id: string
  /** What it was laid out for. A small one goes on a large printer as well. */
  kind: 'small' | 'large'
  plastic: PlasticId
  /** All of it is in this, off the rack, and all of it is for the stall. It is always PLA. */
  finish?: FinishId
  things: OnPlate[]
}

/** What a printer is making. For a plateful, it says what the first thing is as if that were all, and `plate` has every one. */
export type Job = Print & {
  /** Village minutes. */
  left: number
  takes: number
  plate?: (Pick<OnPlate, 'x' | 'y' | 'block'> & { print: Print })[]
}

export interface Printer {
  id: string
  kind: 'small' | 'large' | 'travelling'
  /** Just bought: its next job has a first layer to see to, unless that is one of the quick ones. */
  isNew?: true
  job: Job | null
}

/** Several things from your pegboard for one person, who wants them all together. It waits as long as it takes. */
export interface Box {
  id: string
  /** All of it is in the one, whatever the things are made in by the time you get to it. */
  plastic: PlasticId
  /** Drawn for the plate of a large printer. */
  isLarge?: true
  /** In the order they were asked for, which is the order the lazy way goes in. */
  pieces: { item: string, price: number, isDone: boolean }[]
  /** The morning it came. */
  day: number
  /** Which of the short notes came with it (`story/orders.ts`). */
  note: number
  /** You packed it as quickly as the good way does. */
  isNeat?: true
}

/** One line of the day's takings. */
export interface Entry {
  what: 'mended' | 'posted' | 'stall' | 'window' | 'card' | 'bought'
  /** What was bought. */
  name?: string
  count: number
  /** Pounds in, or out when it is less than nothing. */
  money: number
}
