import type { Save, Village } from '../rules/types'
import type { PrizeKind } from './numbers'
import type { Prize } from './prizes'
import { createDice } from '../rules/dice'
import { HOOK_A_DUCK } from './numbers'
import { prizeOf, prizesToday } from './prizes'

/**
 * Hook a duck. Ducks go round on the water, each with a number underneath, and the hook hangs over the front of it. Lower
 * it when a ring is under it. Or hold the water: then the ducks stop where they are, you choose one, and nothing here
 * takes any notice of how long you are about it.
 */

/** What each number wins, from one up. It is painted on the board beside the water. */
export const NUMBERS: readonly PrizeKind[] = ['duck', 'egg', 'finish', 'card']

/** One of the ducks on the water. They all look the same until you turn one over. */
export interface Afloat {
  number: number
  prize: Prize
}

/** Up, on its way down, in the water, and on its way back up with nothing on it. */
export type Hook = 'up' | 'lowering' | 'in' | 'rising'

export interface Pond {
  /** In the order they go round. Every one has a prize. */
  ducks: readonly Afloat[]
  /** How far round they have gone, as a share of once round: 0 up to 1. */
  turn: number
  isHeld: boolean
  /** The duck the hook is over, while the water is held. */
  over: number
  hook: Hook
  /** Milliseconds it has been doing that. */
  since: number
  /** The duck on the hook. */
  caught: number | null
  /** Tries that have come to nothing since the page was opened, and what was wrong with the last. */
  misses: number
  missed: 'early' | 'late' | null
}

/** Today's ducks. A number whose prize has nowhere to go is not on the water, and there are more of the others. */
export function beginPond(village: Village, save: Save, isHeld = false, prizes = prizesToday(village, save, 'hook-a-duck')): Pond {
  const { under, insteadOf } = HOOK_A_DUCK
  const wanted = NUMBERS.flatMap(kind => Array.from<PrizeKind>({ length: under[kind] }).fill(kind))
  const isHad = (kind: PrizeKind) => prizeOf(kind, prizes) !== null
  const others = insteadOf.filter(isHad)
  const kinds = wanted.map((kind, index) => isHad(kind) ? kind : others[index % others.length]!)
  const ducks = createDice(save, 'pond').shuffle(kinds).map(kind => ({ number: NUMBERS.indexOf(kind) + 1, prize: prizeOf(kind, prizes)! }))
  const pond: Pond = { ducks, turn: 0, isHeld: false, over: 0, hook: 'up', since: 0, caught: null, misses: 0, missed: null }
  return isHeld ? holdWater(pond) : pond
}

/**
 * Where a duck is, as a share of once round from the hook: nothing is right under it, less than nothing is still on its
 * way, and more has gone past. A half is the far side.
 */
export function fromTheHook({ ducks, turn }: Pick<Pond, 'ducks' | 'turn'>, duck: number): number {
  const share = duck / ducks.length + turn
  return share - Math.round(share)
}

/** The duck nearest to where the hook hangs. */
export function nearestDuck(pond: Pick<Pond, 'ducks' | 'turn'>): number {
  const far = pond.ducks.map((_, duck) => Math.abs(fromTheHook(pond, duck)))
  return far.indexOf(Math.min(...far))
}

/**
 * One is just coming to the hook, a little before its ring is under it. That is when there is a sound, because nobody
 * presses the very moment they hear something: whoever waits for it and then presses has that duck.
 */
export function isComing(before: Pond, after: Pond): boolean {
  const { soundsAt } = HOOK_A_DUCK
  const duck = nearestDuck(after)
  return fromTheHook(before, duck) < -soundsAt && fromTheHook(after, duck) >= -soundsAt
}

/** The one the hook would come down on this moment, or null over open water. */
export function underTheHook(pond: Pond): number | null {
  const duck = pond.isHeld ? pond.over : nearestDuck(pond)
  return pond.isHeld || Math.abs(fromTheHook(pond, duck)) <= HOOK_A_DUCK.reach ? duck : null
}

/** The ducks stop where they are, with the hook over the nearest. If it was on its way down it comes up, and that was not a try. */
export function holdWater(pond: Pond): Pond {
  return pond.isHeld || pond.caught !== null ? pond : { ...pond, isHeld: true, over: nearestDuck(pond), hook: 'up', since: 0, missed: null }
}

/** Off they go again, from where they were. */
export function letWaterGo(pond: Pond): Pond {
  return pond.isHeld && pond.caught === null ? { ...pond, isHeld: false } : pond
}

/** With the water held, the hook goes over any duck you like. */
export function chooseDuck(pond: Pond, duck: number): Pond {
  const over = (duck + pond.ducks.length) % pond.ducks.length
  return !pond.isHeld || pond.caught !== null || over === pond.over ? pond : { ...pond, over }
}

/** Down it goes. With the water held there is nothing to wait for: the one you chose is on it. */
export function lowerHook(pond: Pond): Pond {
  if (pond.hook !== 'up' || pond.caught !== null)
    return pond
  return pond.isHeld ? { ...pond, hook: 'in', caught: pond.over, missed: null } : { ...pond, hook: 'lowering', since: 0 }
}

/** Time goes by on the water. It does nothing at all while the water is held, or once there is a duck on the hook. */
export function moveWater(pond: Pond, ms: number): Pond {
  let now = pond
  for (let left = ms; left > 0 && !now.isHeld && now.caught === null; left -= HOOK_A_DUCK.step)
    now = step(now, Math.min(left, HOOK_A_DUCK.step))
  return now
}

function step(pond: Pond, ms: number): Pond {
  const { roundTakes, hookTakes, hookWaits } = HOOK_A_DUCK
  const turned = pond.turn + ms / roundTakes
  const now = { ...pond, turn: turned - Math.floor(turned), since: pond.hook === 'up' ? 0 : pond.since + ms }
  switch (now.hook) {
    case 'up': return now
    case 'lowering': return now.since < hookTakes ? now : { ...now, hook: 'in', since: 0 }
    case 'rising': return now.since < hookTakes ? now : { ...now, hook: 'up', since: 0 }
    case 'in': {
      const caught = underTheHook(now)
      if (caught !== null)
        return { ...now, caught }
      return now.since < hookWaits ? now : { ...now, hook: 'rising', since: 0, misses: now.misses + 1, missed: wasLate(now) ? 'late' : 'early' }
    }
  }
}

/** Whether the one that had gone by when the hook got there was nearer than the one still on its way when it came up. */
function wasLate(pond: Pond): boolean {
  const all = pond.ducks.map((_, duck) => fromTheHook(pond, duck))
  const goneBy = Math.min(...all.filter(far => far > 0)) - HOOK_A_DUCK.hookWaits / HOOK_A_DUCK.roundTakes
  return goneBy < Math.min(...all.filter(far => far <= 0).map(Math.abs))
}

/** How far down the hook is: 0 is up, and 1 is in the water. */
export function hookDepth({ hook, since }: Pond): number {
  const share = Math.min(1, since / HOOK_A_DUCK.hookTakes)
  return { up: 0, lowering: share, in: 1, rising: 1 - share }[hook]
}
