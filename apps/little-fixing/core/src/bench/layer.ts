import type { Save } from '../rules/types'
import type { BenchSkill } from './types'
import { createDice } from '../rules/dice'
import { knackOf } from './knack'
import { LAYER } from './numbers'

/**
 * The first layer. A line of plastic goes down from left to right on a bed that is not quite flat. Holding lowers the
 * nozzle and letting go raises it, and the line comes out as thick as the gap under it.
 */

export interface LayerState {
  /** How high the bed is in five places along the line, evenly spaced, left to right. */
  bed: readonly number[]
  nozzle: number
  /** How thick the line has come out so far, one number for every step of time. Empty until you first hold. */
  line: readonly number[]
  /** Time handed over that does not make a whole step yet. */
  spare: number
  /** The way to go is drawn along the bed: the first time, and once you have a feel for it. */
  isShown: boolean
}

/** This much time has gone by, with the button held or not. */
export interface LayerMove {
  ms: number
  isHeld: boolean
}

/** Steps of time in one line. */
export const LAYER_STEPS = LAYER.lasts / LAYER.step
const A_SECOND = 1000

/** The shape of this printer's bed today. The same however often you try again. */
export function bedOf(save: Pick<Save, 'seed' | 'day'>, printer: string): number[] {
  const dice = createDice(save, `bed ${printer}`)
  return Array.from({ length: LAYER.bedHeights }, () => dice.int(0, LAYER.bedUnevenBy))
}

/** How high the bed is this far along the line, from 0 to 1. It rises and falls gently between the five places. */
export function bedAt({ bed }: Pick<LayerState, 'bed'>, along: number): number {
  const place = Math.min(Math.max(along, 0), 1) * (bed.length - 1)
  const before = Math.min(Math.floor(place), bed.length - 2)
  const share = place - before
  const eased = share * share * (3 - 2 * share)
  return bed[before]! + (bed[before + 1]! - bed[before]!) * eased
}

/** How far along the line you are, from 0 to 1. */
export const layerDone = ({ line }: Pick<LayerState, 'line'>): number => line.length / LAYER_STEPS

/** Whether a line this thick will stick: neither squeezed flat nor laid on thin air. */
export const isGoodLine = (thick: number): boolean => Math.abs(thick - LAYER.rightGap) <= LAYER.bandEitherSide

/** Whether the nozzle was too close to the bed, too far from it, or right: what somebody beside you would call out. */
export type NozzleHeight = 'low' | 'right' | 'high'

export function heightOf(thick: number): NozzleHeight {
  if (isGoodLine(thick))
    return 'right'
  return thick < LAYER.rightGap ? 'low' : 'high'
}

/** Which of the two it was for longer, over everything that has gone down so far. So a nest can say why it is one. */
export function mostlyOff({ line }: Pick<LayerState, 'line'>): 'low' | 'high' {
  const heights = line.map(heightOf)
  const count = (height: NozzleHeight) => heights.filter(other => other === height).length
  return count('low') >= count('high') ? 'low' : 'high'
}

/** Out of 100, how much of what has gone down so far is the right thickness. */
export function goodShare({ line }: Pick<LayerState, 'line'>): number {
  return line.length === 0 ? 0 : line.filter(isGoodLine).length / line.length * 100
}

/** What a finished line comes to, from its good share. Under the lowest it comes up off the bed, and is a nest. */
export function layerGrade(share: number): 'neat' | 'fine' | 'lost' {
  if (share >= LAYER.neatFrom)
    return 'neat'
  return share >= LAYER.fineFrom ? 'fine' : 'lost'
}

/** What a steady hand would do this moment: hold, or let go. For "The usual way", drawn going down by itself. */
export function steadyHand(state: LayerState): boolean {
  return state.nozzle > bedAt(state, layerDone(state)) + LAYER.rightGap
}

/** One step of time. The nozzle never goes through the bed, or up out of sight. */
function step(state: LayerState, isHeld: boolean): LayerState {
  const by = (isHeld ? -LAYER.lowersBy : LAYER.raisesBy) * LAYER.step / A_SECOND
  const bed = bedAt(state, (state.line.length + 1) / LAYER_STEPS)
  const nozzle = Math.min(Math.max(state.nozzle + by, bed), LAYER.nozzleHighest)
  return { ...state, nozzle, line: [...state.line, nozzle - bed] }
}

export const layerSkill: BenchSkill<LayerState, LayerMove> = {
  id: 'layer',

  begin({ save, printer = '' }) {
    const bed = bedOf(save, printer)
    return { bed, nozzle: bed[0]! + LAYER.rightGap, line: [], spare: 0, isShown: knackOf(save, 'layer') !== 'learning' }
  },

  /** Nothing goes down until you first hold, and a phone that stops for a moment does not carry on without you. */
  move(state, { ms, isHeld }) {
    const isWaiting = state.line.length === 0 && state.spare === 0 && !isHeld
    if (ms <= 0 || isWaiting || state.line.length >= LAYER_STEPS)
      return state
    let after = { ...state, spare: state.spare + Math.min(ms, LAYER.longestMove) }
    while (after.spare >= LAYER.step && after.line.length < LAYER_STEPS)
      after = { ...step(after, isHeld), spare: after.spare - LAYER.step }
    return after
  },

  result: state => state.line.length < LAYER_STEPS ? null : layerGrade(goodShare(state)),
}
