import type { DayName } from './calendar'
import type { Block, PlasticId } from './types'
import data from './plans.json'

/** The twelve plans on the board in the post office, and the plain pieces they are printed in. Only what is written down: `plans.ts` is what can happen to them. */

export type PlanId = 'bench' | 'vane' | 'lights' | 'roof' | 'beds' | 'coat' | 'slide' | 'stones' | 'bandstand' | 'path' | 'small-village' | 'plinth'
/** What can go on the empty plinth. */
export type PlinthId = 'gate-handle' | 'tram' | 'cat'

/** What you can say to somebody who asks, half way through one of the bigger ones. */
export type PlanTurn = 'stripes' | 'stars' | 'seat' | 'bell' | 'step' | 'sea'

/** How it is drawn: pegs and string, half built, and there for good. */
export type PlanStage = 'pegs' | 'half' | 'done'

export interface Plan {
  id: PlanId
  money: number
  plastic: PlasticId
  /** How many of each piece. All of them together are the printing on the board. */
  pieces: Record<string, number>
  /** You say which of these it is to be. */
  choices?: PlinthId[]
  /** Somebody asks you which of these it is to be, once it is half built. It is built just the same if you never say. */
  turns?: PlanTurn[]
}

/** How far one has got: what you have put in, and what is printed for it. */
export interface PlanSoFar {
  money: number
  prints: number
  /** Everything that has ever come off a printer for it, by the piece. What is not put in yet is in your bag. */
  made?: Record<string, number>
  choice?: string
  /** What you said when you were asked, half way. */
  turn?: string
  /** The day it was finished. It is there for good from then. */
  day?: number
}

export interface PlanPiece {
  id: string
  name: string
  block: Block
}

interface Hours { from: number, until: number }

const written = data as unknown as {
  halfWay: number
  handfuls: number[]
  band: Hours & { days: DayName[] }
  /** When somebody is on the bench, one after another, and when you can be, if nobody is, and for how long. */
  sitting: Hours[]
  yourSit: Hours & { minutes: number }
  /** When there is somebody under the bus stop roof, if it is wet. */
  waiting: Hours[]
  sliding: Hours
  pieces: PlanPiece[]
  list: Plan[]
}

/** From here on it is drawn half built: a half of the money and the printing, taken together. */
export const { halfWay, handfuls, band, sitting, sliding, waiting, yourSit } = written
/** In the order they are on the board, which is the cheapest first. Yours is up to you. */
export const plans: readonly Plan[] = written.list
export const planPieces: readonly PlanPiece[] = written.pieces

export const findPiece = (id: string): PlanPiece | undefined => planPieces.find(piece => piece.id === id)

export function findPlan(id: string): Plan {
  const plan = plans.find(candidate => candidate.id === id)
  if (!plan)
    throw new Error(`No plan called ${id}`)
  return plan
}

/** Things to print, all told. */
export const printsFor = ({ pieces }: Pick<Plan, 'pieces'>): number => Object.values(pieces).reduce((sum, count) => sum + count, 0)
