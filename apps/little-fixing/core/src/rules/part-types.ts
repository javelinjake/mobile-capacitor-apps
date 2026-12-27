import type { AreaId, Axis, Block, PlaceId, PlasticId, SetId, SkillId, Who } from './types'

export interface Part {
  id: string
  number: number
  name: string
  /** How many come in one print, for a set of hooks or clips. */
  count?: number
  who: Who
  /** Where it is broken. */
  area: AreaId
  /** Where the person asks, when that is not where it is broken. */
  askAt?: AreaId
  clue: string
  plastic: PlasticId
  sizes: { name: string, mm: number }[]
  /** Village minutes for one print. */
  minutes: number
  /** Needs the large printer and three prints' worth of plastic. */
  big: boolean
  pays: number
  sells: number
  /** Parts that have to be fitted before anybody asks. */
  needs: string[]
  /** Parts that have to be fitted before you can take it on by looking at it. Nothing here at all when somebody has to ask. */
  findAfter?: string[]
  opens?: AreaId
  /** The smallest place of work this job waits for. */
  place?: PlaceId
  /** Only the lens gear: printed and fitted in pieces. */
  pieces?: number
  /** The first day it can be asked for or found. Nothing here means from the start. */
  from?: number
  /** What it asks of you at the bench, besides the plastic. Two at most, and nothing for the quick ones. */
  skills?: SkillId[]
  /** The same for something fitted in pieces, piece by piece, in place of `skills`. */
  eachPiece?: SkillId[][]
  /** How it sits, which says how much room to leave: it stays put, it comes on and off, or it goes round. */
  fit?: 'stays' | 'slides' | 'turns'
  /** What they say about that, when you ask how much room it should have. `check` reads it the way it reads `clue`. */
  fitClue?: string
  /** The room it takes on a plate. Nothing for a big one, which has the plate to itself. */
  block?: Block
  /** The pieces it comes in, for one that asks you to fill the plate with them. */
  plate?: Block[]
  /** Which of its own sides it gets pulled along, and which it needs props to stand on. The third is the way to lay it. */
  way?: { pull: Axis, props: Axis }
  /** The drawing to finish, in `bench/shapes.ts`. */
  shape?: string
  /** The board of pegs to fill, in `bench/boards.ts`. */
  gears?: string
  /** Nothing for the sixty on the pegboard. */
  set?: SetId
  /** Who puts it in the notebook, when it is not somebody asking: you noticed it, or it came with a side quest, a letter or a scene. */
  comesFrom?: 'you' | 'quest' | 'letter' | 'scene'
}
