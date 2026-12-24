import type { Balance } from './balance'
import type { EconomyState } from './state'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { rulesFor } from './perks'
import { earn, tapValue } from './settle'
import { counted } from './tour/state'

export interface TapResult {
  state: EconomyState
  credits: number
  lucky: boolean
  /** This tap filled the bar and set the turbo off. */
  turbo: boolean
}

/** One tap on the race: pays at once, now and then luckily, and charges the turbo, which starts by itself when full. */
export function tap(state: EconomyState, balance: Balance): TapResult {
  const { luckyOneIn, turbo: boost } = rulesFor(state, balance)
  const lucky = createRng(hashSeed(state.seed, 'tap', state.taps)).int(1, luckyOneIn) === 1
  const credits = tapValue(state, balance) * (lucky ? balance.lucky.times : 1)
  const running = state.turbo.leftMs > 0
  const charge = running ? state.turbo.charge : state.turbo.charge + 1
  const turbo = charge >= boost.taps
  return {
    credits,
    lucky,
    turbo,
    state: {
      ...earn(turbo ? counted(state, 'turbos') : state, credits),
      taps: state.taps + 1,
      turbo: turbo ? { charge: 0, leftMs: boost.ms } : running ? state.turbo : { charge, leftMs: 0 },
    },
  }
}
