/** Millimetres from the middle of the board. Right and down are positive, as on a screen. */
export interface Point { x: number, y: number }

export type HitKind = 'single' | 'double' | 'treble' | 'outer' | 'bull' | 'miss'

/** What a spot on the board is worth, before any mat or landlord has a say. */
export interface Bed { kind: HitKind, number: number, times: number }

/** Distances from the middle, as real boards are measured, with whatever the mats have done to them. */
export interface Board {
  bull: number
  outer: number
  trebleFrom: number
  trebleTo: number
  doubleFrom: number
  edge: number
  /** How many times its usual width a number’s treble is. */
  wider: Readonly<Record<number, number>>
  /** How many places clockwise it has been turned. */
  turned: number
}
