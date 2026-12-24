import type { FieldLayout } from '../flock/field'
import type { Lot } from '../flock/flock'

export type GroupId = 'lowland' | 'hillside' | 'fell'

/** One of the thirty fields, as plain data. Everything about how it plays is here or in `FLOCK`. */
export interface FieldPlan extends FieldLayout {
  /** 1 to 30, in the order they are played. */
  id: number
  name: string
  /** One line, shown under the field before it starts. */
  tip: string
  /** New sheep that join here. */
  adds: number
  lambs?: number
  rams?: number
  /** Where each group of sheep starts. */
  lots: readonly Lot[]
  /** Until dusk. */
  seconds: number
}

export interface FieldGroup {
  id: GroupId
  name: string
  from: number
  to: number
  /** What is new here. */
  about: string
  /** Sheep needed to be let in, as well as the field before. */
  needs: number
}
