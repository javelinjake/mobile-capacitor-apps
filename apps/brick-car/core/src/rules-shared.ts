import type { RunState } from './challenge'

/** Small steps every rule is made of. */
export function flag(run: RunState, reason: string): RunState {
  return run.practiceReasons.includes(reason) ? run : { ...run, practiceReasons: [...run.practiceReasons, reason] }
}

export const bump = (run: RunState, values: Record<string, number>): RunState => ({ ...run, scratch: { ...run.scratch, ...values } })

export function elapsed(run: RunState, tick: number, rate: number) {
  return run.startTick === null ? 0 : (tick - run.startTick) / rate
}

export function finish(run: RunState, tick: number, metrics: Record<string, number>): RunState {
  return { ...run, status: 'finished', endTick: tick, metrics: { ...run.metrics, ...metrics } }
}
