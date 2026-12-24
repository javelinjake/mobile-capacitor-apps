import type { Rng } from '@ld/utils/random/rng'
import type { FieldPlan } from '../fields/types'
import type { FieldLayout } from '../flock/field'
import type { Lot } from '../flock/flock'
import { dayKeyToNumber } from '@ld/utils/date/local-time'
import { createRng } from '@ld/utils/random/rng'
import { openUp } from '../fields'
import { BOTTOM, BOTTOM_LEFT, BOTTOM_RIGHT, LEFT, MIDDLE, RIGHT, TOP_RIGHT } from '../fields/lots'
import { TRIAL_SHEEP } from './score'

/** Half a year of names before one comes round again. */
const NAMES = [
  'Hedge Corner',
  'Mill Lane',
  'Crow Wood',
  'Long Acre',
  'Bell Hill',
  'Marsh End',
  'Copse Side',
  'Kiln Field',
  'Windy Nook',
  'Fox Cover',
  'Church Meadow',
  'Quarry Bank',
  'Alder Holt',
  'Drover’s Rest',
  'Pond Close',
  'High Pasture',
  'Badger Dell',
  'Sexton’s Piece',
  'Cold Harbour',
  'Ferny Hollow',
  'Barley Croft',
  'Rook Hill',
  'Willow Garth',
  'Tup Field',
  'Lark Rise',
  'Gorse Common',
] as const

const LOTS: readonly Lot[] = [MIDDLE, LEFT, RIGHT, BOTTOM_LEFT, BOTTOM, BOTTOM_RIGHT, TOP_RIGHT]

export type TrialPlan = Omit<FieldPlan, 'id' | 'adds' | 'tip'> & { week: string }

/** Bushes in the middle of the field, clear of where the sheep start and of each other. */
function bushesFor(rng: Rng, lots: readonly Lot[], many: number): NonNullable<FieldLayout['bushes']> {
  const bushes: NonNullable<FieldLayout['bushes']> = []
  for (let tries = 0; tries < 40 && bushes.length < many; tries++) {
    const bush = { x: 0.2 + rng.next() * 0.6, y: 0.44 + rng.next() * 0.32, r: rng.int(20, 27) }
    const isClear = [...lots, ...bushes].every(other => Math.hypot(other.x - bush.x, (other.y - bush.y) * 1.6) > 0.24)
    if (isClear)
      bushes.push(bush)
  }
  return bushes
}

/** What is in the way this week. */
function layoutFor(rng: Rng, lots: readonly Lot[]): FieldLayout {
  const gate = { x: rng.pick([0.3, 0.4, 0.5, 0.6, 0.7]), width: rng.pick([0.85, 0.95, 1]) }
  switch (rng.weighted([3, 3, 2])) {
    case 0:
      return { gate, bushes: bushesFor(rng, lots, rng.int(1, 3)) }
    case 1:
      return { gate, crossings: [{ kind: 'wall', y: 0.6, ways: [{ x: rng.pick([0.3, 0.5, 0.7]), width: 0.34 }] }] }
    default:
      return { gate, crossings: [{ kind: 'stream', y: 0.6, ways: [{ x: rng.pick([0.28, 0.5, 0.72]), width: 0.32 }] }] }
  }
}

/** The weekly trial's field. Everyone with the same week gets the same one, so nothing has to be sent out for it. */
export function trialFor(week: string): TrialPlan {
  const rng = createRng(`trial ${week}`)
  const lots = rng.shuffle(LOTS).slice(0, rng.int(2, 3))
  return {
    week,
    name: NAMES[Math.floor(dayKeyToNumber(week) / 7) % NAMES.length],
    lots,
    lambs: rng.int(6, 14),
    rams: rng.int(0, 2),
    seconds: 150,
    ...layoutFor(rng, lots),
  }
}

/** The trial ready to run: the same sixty sheep in the same places for everyone, every go. */
export function openTrial(plan: TrialPlan) {
  return openUp(plan, TRIAL_SHEEP, `trial ${plan.week} flock`)
}
