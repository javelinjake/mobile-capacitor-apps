import type { Balance } from './balance'
import type { EconomyState, RunState } from './state'
import { withField } from './state'

/** Team laps to reach gate `index` in the current house. The first gates never scale; later ones grow with the house. */
export function gateLaps(state: Pick<EconomyState, 'moves'>, balance: Balance, index: number): number {
  const base = balance.gates[index]!.laps
  if (base <= balance.moving.fixedGateLaps)
    return base
  return base * Math.min(state.moves + 1, balance.moving.houseMultiplierCap)
}

/** Work a car adds each millisecond: its class times the fleet's pace points. */
export function carRate(state: Pick<EconomyState, 'run' | 'research'>, balance: Balance, slot: number): number {
  const { pace } = balance
  const points = pace.basePoints + pace.motorPoints * state.run.level.motor + pace.draftPoints * state.research.draft
  return (slot % 2 === 0 ? pace.sprinter : pace.cruiser) * points
}

/** The whole field's rate, every car added up (queued cars included: they are about to leave). */
export function fieldRate(state: Pick<EconomyState, 'run' | 'research'>, balance: Balance): number {
  let total = 0
  for (let slot = 0; slot < state.run.phase.length; slot++)
    total += carRate(state, balance, slot)
  return total
}

/** Credits one car lap pays now. */
export function lapValue(state: Pick<EconomyState, 'run' | 'research' | 'earned'>, balance: Balance): number {
  const { pay } = balance
  const credits = pay.baseCredits + pay.sponsorCredits * state.run.level.sponsor + pay.partnerCredits * state.research.sponsor_plus
  const track = pay.trackTenths + pay.trackTenthsPerLevel * state.run.level.track
  const blueprints = pay.blueprintTenths + pay.blueprintTenthsEach * Math.min(state.earned, pay.blueprintCap)
  return Math.floor(credits * track * blueprints / (pay.trackTenths * pay.blueprintTenths)) + Math.min(state.earned, pay.movedFlat)
}

/** Laps the whole field completes in `ms` from where each car is now. */
function lapsIn(run: RunState, rates: readonly number[], lapWork: number, ms: number): number {
  let laps = 0
  for (let slot = 0; slot < run.phase.length; slot++)
    laps += Math.max(0, Math.floor((run.phase[slot]! + ms * rates[slot]!) / lapWork))
  return laps
}

/** A gate reached during a settlement, and when, in run milliseconds. */
export interface GateEvent {
  id: string
  stage: number
  elapsed: number
}

export interface Settlement {
  state: EconomyState
  events: GateEvent[]
  /** Team laps and credits paid by this settlement. */
  laps: number
  credits: number
}

export type SettleMode = 'foreground' | 'away'

/**
 * Runs the house for `ms` milliseconds. Time away is capped at `awayCapMs`; foreground time at `foregroundCapMs`.
 * Laps are counted with division, never one at a time: when a gate falls inside the interval, a binary search finds
 * the first whole millisecond that reaches it, every crossing up to then is paid at the old rate, the gate adds its cars,
 * and the rest of the interval carries on. Splitting an interval anywhere gives the same result as settling it whole.
 * Zero or negative time returns the same state object.
 */
export function settle(state: EconomyState, balance: Balance, ms: number, mode: SettleMode = 'foreground'): Settlement {
  if (!Number.isSafeInteger(ms))
    throw new RangeError('Expected whole milliseconds')
  let left = Math.max(0, Math.min(ms, mode === 'away' ? balance.awayCapMs : balance.foregroundCapMs))
  if (left === 0)
    return { state, events: [], laps: 0, credits: 0 }

  const { lapWork } = balance
  // Local copies, changed in place below and returned as a new state: the caller's state is never touched.
  const run: RunState = { ...state.run, phase: [...state.run.phase], slotLaps: [...state.run.slotLaps] }
  const current: EconomyState = { ...state, run }
  const events: GateEvent[] = []
  let paidLaps = 0
  let paidCredits = 0
  let lifetimeLaps = state.lifetime.laps
  let lifetimeCredits = state.lifetime.credits

  while (left > 0) {
    const rates = run.phase.map((_, slot) => carRate(current, balance, slot))
    const next = run.stage + 1
    let dt = left
    if (next < balance.gates.length) {
      const goal = gateLaps(current, balance, next)
      if (run.laps + lapsIn(run, rates, lapWork, dt) >= goal) {
        let low = 1
        while (low < dt) {
          const mid = Math.floor((low + dt) / 2)
          if (run.laps + lapsIn(run, rates, lapWork, mid) >= goal)
            dt = mid
          else
            low = mid + 1
        }
      }
    }

    const value = lapValue(current, balance)
    let laps = 0
    for (let slot = 0; slot < run.phase.length; slot++) {
      const total = run.phase[slot]! + dt * rates[slot]!
      const crossed = Math.max(0, Math.floor(total / lapWork))
      run.slotLaps[slot] = run.slotLaps[slot]! + crossed
      run.phase[slot] = total < 0 ? total : total % lapWork
      laps += crossed
    }
    const credits = laps * value
    run.laps += laps
    run.coins += credits
    run.gross += credits
    run.elapsed += dt
    lifetimeLaps += laps
    lifetimeCredits += credits
    paidLaps += laps
    paidCredits += credits
    left -= dt

    while (run.stage + 1 < balance.gates.length && run.laps >= gateLaps(current, balance, run.stage + 1)) {
      run.stage++
      const grown = withField(current, balance)
      run.phase = grown.run.phase
      run.slotLaps = grown.run.slotLaps
      events.push({ id: balance.gates[run.stage]!.id, stage: run.stage, elapsed: run.elapsed })
    }
  }

  return { state: { ...current, lifetime: { laps: lifetimeLaps, credits: lifetimeCredits } }, events, laps: paidLaps, credits: paidCredits }
}
