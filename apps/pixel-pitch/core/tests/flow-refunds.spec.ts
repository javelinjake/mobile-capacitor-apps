import type { ClubState, FlowContext } from '../src'
import { describe, expect, it } from 'vitest'
import { canBuy, carryPurchase, DEFAULT_CONFIG, generateCatalogue, isPurchaseGrant, newClubState, passActive, payPurchase, productById, refundPurchase } from '../src'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 9, 12)
const catalogue = generateCatalogue(config)
const byId = new Map(catalogue.map(player => [player.id, player]))
const context = (state: ClubState = newClubState(T0, config), now = T0): FlowContext => ({ state, cards: [], catalogue, players: id => byId.get(id), config, clubId: 'club-1', now })
const pay = (ctx: FlowContext, productId: string) => payPurchase(ctx, productId)!

describe('refunds', () => {
  it('takes back the gems a pack paid, even when they are spent, so spending them first gains nothing', () => {
    const start = context()
    const bought = pay(start, 'pp_gems_500')
    expect(isPurchaseGrant(bought.grant)).toBe(true)
    // All of it spent before the refund lands.
    const spent = { ...bought.state, idle: { ...bought.state.idle, gems: 0 } }
    const refunded = refundPurchase(context(spent), bought.grant)
    expect(refunded.state.idle.gems).toBe(-productById(config, 'pp_gems_500')!.rewards[0].amount)
    expect(refunded.ledger).toEqual([{ currency: 'gems', amount: -550, reason: 'refund', ref: 'pp_gems_500' }])
  })

  it('ends the League Pass and the Licence at once', () => {
    const pass = pay(context(), 'pp_league_pass')
    expect(passActive(pass.state, T0, config)).toBe(true)
    expect(passActive(refundPurchase(context(pass.state), pass.grant).state, T0, config)).toBe(false)

    const licence = pay(context(), 'pp_chairman_licence')
    expect(refundPurchase(context(licence.state), licence.grant).state.perks.licence).toBe(false)
  })

  it('takes back what the starter offer gave, never below none for a Star Signing already chosen, and it is not on sale again', () => {
    const bought = pay(context(), 'pp_starter')
    const chosen = { ...bought.state, signings: { ...bought.state.signings, pending: 0 } }
    const refunded = refundPurchase(context(chosen), bought.grant).state
    expect(refunded.signings.pending).toBe(0)
    expect(refunded.coins).toBe(newClubState(T0, config).coins)
    expect(canBuy(refunded, productById(config, 'pp_starter')!, config, T0)).toBe(false)
  })

  it('a second Pass in a season paid gems, so its refund takes the gems and leaves the first Pass on', () => {
    const first = pay(context(), 'pp_league_pass')
    const second = pay(context(first.state), 'pp_league_pass')
    expect(second.grant.passSeason).toBeUndefined()
    const refunded = refundPurchase(context(second.state), second.grant).state
    expect(passActive(refunded, T0, config)).toBe(true)
    expect(refunded.idle.gems).toBe(first.state.idle.gems)
  })
})

describe('carrying a purchase to another club', () => {
  it('gives the same rewards, the Pass for this season, and the Licence', () => {
    const guest = context()
    const gems = pay(guest, 'pp_gems_80').grant
    const pass = pay(guest, 'pp_league_pass').grant
    const licence = pay(guest, 'pp_chairman_licence').grant
    let account = newClubState(T0, config)
    for (const grant of [gems, pass, licence])
      account = carryPurchase(context(account), grant).state
    expect(account.idle.gems).toBe(newClubState(T0, config).idle.gems + 80)
    expect(passActive(account, T0, config)).toBe(true)
    expect(account.perks.licence).toBe(true)
  })

  it('does not carry a Pass from a season that has ended', () => {
    const pass = pay(context(), 'pp_league_pass').grant
    const later = T0 + (config.pass.seasonDays + 1) * 24 * 60 * 60 * 1000
    expect(passActive(carryPurchase(context(newClubState(later, config), later), pass).state, later, config)).toBe(false)
  })
})
