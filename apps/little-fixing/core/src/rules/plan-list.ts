import type { DayName } from './calendar'
import type { Block, PlasticId } from './types'
import data from './plans.json'

/** The twelve plans on the board in the post office, and the plain pieces they are printed in. Only what is written down: `plans.ts` is what can happen to them. */

export type PlanId = 'bench' | 'vane' | 'lights' | 'roof' | 'beds' | 'coat' | 'slide' | 'stones' | 'bandstand' | 'path' | 'small-village' | 'plinth'
/** What can go on the empty plinth. */
export type PlinthId = 'gate-handle' | 'tram' | 'cat'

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
}

/** How far one has got: what you have put in, and what is printed for it. */
export interface PlanSoFar {
  money: number
  prints: number
  /** Everything that has ever come off a printer for it, by the piece. What is not put in yet is in your bag. */
  made?: Record<string, number>
  choice?: string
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
  sitting: Hours
  sliding: Hours
  pieces: PlanPiece[]
  list: Plan[]
}

/** From here on it is drawn half built: a half of the money and the printing, taken together. */
export const { halfWay, handfuls, band, sitting, sliding } = written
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
