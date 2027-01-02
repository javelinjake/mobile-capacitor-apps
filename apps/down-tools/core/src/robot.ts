import type { Balance } from './config'
import type { DigState } from './state'
import { buyGear, buyKit, crewOffer, crewShown, gearOffer, hire, kitShown, learn, perkOffer } from './buy'
import { PERK_IDS } from './ids'
import { payBonus, steadyPower, tapPower } from './power'

/**
 * A pretend player's next purchase: whatever pays for itself soonest, kit included, if there is money for it now. It is
 * what the pacing script and the tests play with.
 */
export function shop(state: DigState, balance: Balance, tapsPerSecond: number): DigState {
  const rate = (at: DigState) => (steadyPower(at, balance) + tapPower(at, balance) * tapsPerSecond) * payBonus(at, balance)
  const now = rate(state)
  let best: { state: DigState, wait: number } | null = null
  const consider = (result: { ok: true, state: DigState } | { ok: false }, price: number) => {
    if (!result.ok)
      return
    const gain = rate(result.state) / now - 1
    const wait = price / Math.max(gain, 1e-9)
    if (!best || wait < best.wait)
      best = { state: result.state, wait }
  }
  for (const id of ['tool', 'bucket', 'grease'] as const) {
    const { level, price } = gearOffer(state, balance, id)
    consider(buyGear(state, balance, id, level), price)
  }
  for (const id of crewShown(state)) {
    const { level, price } = crewOffer(state, balance, id)
    // Somebody new is always worth having.
    consider(hire(state, balance, id, level), level === 0 ? 0 : price)
  }
  for (const id of kitShown(state, balance))
    consider(buyKit(state, balance, id), balance.kit[id].price * 0.5)
  return (best as { state: DigState } | null)?.state ?? state
}

/** Spends know-how the way most people would: the cheapest thing on the list. */
export function study(state: DigState, balance: Balance): DigState {
  for (;;) {
    const cheapest = PERK_IDS
      .map(id => ({ id, offer: perkOffer(state, balance, id) }))
      .filter(({ offer }) => offer.canBuy)
      .sort((a, b) => a.offer.price - b.offer.price)[0]
    if (!cheapest)
      return state
    const result = learn(state, balance, cheapest.id, cheapest.offer.level)
    if (!result.ok)
      return state
    state = result.state
  }
}
