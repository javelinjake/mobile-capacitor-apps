import type { ClubState } from './club-state'
import type { Reward } from './config'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { Product } from './flow-shop'
import { applyPurchase } from './flow-shop'
import { grantReward, seasonOf } from './progress'

/**
 * What one store purchase gave a club, written down when it is paid so that a refund can take back exactly that and a
 * guest's purchases can follow them into an account. Plain data, stored with the purchase event on the server.
 */
export interface PurchaseGrant {
  productId: string
  /** Everything paid out: currencies, packs, Star Signings. */
  rewards: Reward[]
  /** The League Pass season it switched on, when it did (a second Pass in a season pays gems instead). */
  passSeason?: number
  /** It gave the Chairman's Licence. */
  licence?: boolean
}

/** Pays a store purchase, as `applyPurchase` does, and says what it gave. Null for a product the rules do not know. */
export function payPurchase(ctx: FlowContext, productId: string): (FlowResult<{ product: Product, rewards: Reward[] }> & { grant: PurchaseGrant }) | null {
  const result = applyPurchase(ctx, productId)
  if (!result)
    return null
  const { product, rewards } = result.extra!
  const passSeason = product.kind === 'pass' && rewards.length === 0 ? seasonOf(ctx.now, ctx.config) : undefined
  const grant: PurchaseGrant = { productId, rewards, ...(passSeason !== undefined ? { passSeason } : {}), ...(product.kind === 'licence' ? { licence: true } : {}) }
  return { ...result, grant }
}

/**
 * Gives a purchase made on another club (a guest's, before they signed in to an account that already had a club) to
 * this one: the same rewards, the Pass if it is still this season, and the Licence. The starter offer's own "once" is
 * not carried: it was bought, and its rewards are what it gave.
 */
export function carryPurchase(ctx: FlowContext, grant: PurchaseGrant): FlowResult {
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  for (const reward of grant.rewards) {
    const paid = grantReward(state, reward, 'purchase-carried', grant.productId)
    state = paid.state
    ledger.push(...paid.ledger)
  }
  if (grant.passSeason !== undefined && grant.passSeason === seasonOf(ctx.now, ctx.config))
    state = { ...state, idle: { ...state.idle, hasPass: true, passSeason: grant.passSeason } }
  if (grant.licence)
    state = { ...state, perks: { ...state.perks, licence: true } }
  return { state, ledger }
}

/** Takes one reward back. Money may go below zero; things that are counted (packs, Star Signings) stop at none. */
function takeBack(state: ClubState, reward: Reward, ref: string): { state: ClubState, ledger: LedgerEntry[] } {
  const reason = 'refund'
  switch (reward.kind) {
    case 'coins':
      return { state: { ...state, coins: state.coins - reward.amount }, ledger: [{ currency: 'coins', amount: -reward.amount, reason, ref }] }
    case 'gems':
      return { state: { ...state, idle: { ...state.idle, gems: state.idle.gems - reward.amount } }, ledger: [{ currency: 'gems', amount: -reward.amount, reason, ref }] }
    case 'tokens':
      return { state: { ...state, tokens: state.tokens - reward.amount }, ledger: [{ currency: 'tokens', amount: -reward.amount, reason, ref }] }
    case 'packs':
      return { state: { ...state, idle: { ...state.idle, shelfPacks: Math.max(0, state.idle.shelfPacks - reward.amount) } }, ledger: [] }
    case 'starPacks':
      return { state: { ...state, starPacks: Math.max(0, state.starPacks - reward.amount) }, ledger: [] }
    case 'signing':
      return { state: { ...state, signings: { ...state.signings, pending: Math.max(0, state.signings.pending - reward.amount) } }, ledger: [] }
    case 'kit':
      return { state: reward.id ? { ...state, kits: state.kits.filter(kit => kit !== reward.id) } : state, ledger: [] }
    case 'energy':
      return { state: { ...state, energy: { ...state.energy, extra: Math.max(0, (state.energy.extra ?? 0) - reward.amount) } }, ledger: [] }
  }
}

/**
 * Takes back a purchase the store has refunded: what `grant` says it gave. Gems and coins already spent leave the
 * balance below zero, so nothing that costs them can be bought until they are earned back; that is what makes "buy,
 * spend, ask for a refund" pointless. What cannot be counted back is left (a Star Signing already chosen, Pass tiers
 * already claimed). The Pass and the Licence end at once.
 */
export function refundPurchase(ctx: FlowContext, grant: PurchaseGrant): FlowResult {
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  for (const reward of grant.rewards) {
    const taken = takeBack(state, reward, grant.productId)
    state = taken.state
    ledger.push(...taken.ledger)
  }
  if (grant.passSeason !== undefined && state.idle.passSeason === grant.passSeason)
    state = { ...state, idle: { ...state.idle, hasPass: false, passSeason: -1 } }
  if (grant.licence)
    state = { ...state, perks: { ...state.perks, licence: false } }
  return { state, ledger }
}

/** Whether a stored value is a grant this module wrote (the server keeps them as JSON). */
export function isPurchaseGrant(value: unknown): value is PurchaseGrant {
  const grant = value as Partial<PurchaseGrant> | null
  return !!grant && typeof grant.productId === 'string' && Array.isArray(grant.rewards)
}
