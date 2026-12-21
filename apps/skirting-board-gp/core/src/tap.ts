import type { Balance } from './balance'
import type { EconomyState } from './state'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { earn, tapValue } from './settle'

export interface TapResult {
  state: EconomyState
  credits: number
  lucky: boolean
  /** This tap filled the bar and set the turbo off. */
  turbo: boolean
}

/** One tap on the race: pays at once, now and then luckily, and charges the turbo, which starts by itself when full. */
export function tap(state: EconomyState, balance: Balance): TapResult {
  const { lucky: luck, turbo: boost } = balance
  const lucky = createRng(hashSeed(state.seed, 'tap', state.taps)).int(1, luck.oneIn) === 1
  const credits = tapValue(state, balance) * (lucky ? luck.times : 1)
  const running = state.turbo.leftMs > 0
  const charge = running ? state.turbo.charge : state.turbo.charge + 1
  const turbo = charge >= boost.taps
  return {
    credits,
    lucky,
    turbo,
    state: {
      ...earn(state, credits),
      taps: state.taps + 1,
      turbo: turbo ? { charge: 0, leftMs: boost.ms } : running ? state.turbo : { charge, leftMs: 0 },
    },
  }
}
