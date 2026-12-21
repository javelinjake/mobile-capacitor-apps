import type { Rng } from '@ld/utils/random/rng'
import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { LostCustomer, LostFamily, LostItem, LostRank, LostState } from './types'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { rankBy } from '../shared/ranking'

/**
 * Lost Property Office. Everyone works the counter of the same lost property office. Each phone holds a few items
 * and has a customer after something on someone else's phone. Describe it out loud; whoever has it taps it, then your
 * name. The right item serves the customer and the next one walks in. The wrong one comes back, and costs a moment.
 * Two shifts: the second has more lookalikes, and the customers only describe what they lost.
 */

type Step = LostState | { state: LostState, room: Room }

const later = (ms: number, room: Room, ctx: Ctx) => ctx.now + timed(ms, room.extraTime, ctx.config)

function allItems(families: LostFamily[]): LostItem[] {
  return families.flatMap(family => family.items.map(item => ({ ...item, family: family.id })))
}

/** Items on each counter for this many players, leaving at least one spare each in the back room. */
export function counterSizeFor(players: number, available: number, ctx: Pick<Ctx, 'config'>): number {
  const { counterSize, minCounter } = ctx.config.lost
  return Math.max(minCounter, Math.min(counterSize, Math.floor((available - players) / players)))
}

/**
 * The items for a shift. Lookalikes: whole families, as few as will do, so the room is full of near misses.
 * Otherwise a few from every family in turn, so like things are spread thin.
 */
export function pickItems(families: LostFamily[], need: number, lookalikes: boolean, rng: Rng): LostItem[] {
  const shuffled = rng.shuffle(families).map(family => ({ ...family, items: rng.shuffle(family.items) }))
  if (lookalikes) {
    const chosen: LostFamily[] = []
    for (const family of shuffled) {
      if (chosen.reduce((sum, entry) => sum + entry.items.length, 0) >= need)
        break
      chosen.push(family)
    }
    return allItems(chosen)
  }
  const picked: LostItem[] = []
  for (let round = 0; picked.length < need; round++) {
    const before = picked.length
    for (const family of shuffled) {
      const item = family.items[round]
      if (item && picked.length < need)
        picked.push({ ...item, family: family.id })
    }
    if (picked.length === before)
      break
  }
  return picked
}

const wantedNow = (state: LostState) => new Set(Object.values(state.customers).flatMap(customer => customer ? [customer.itemId] : []))

/** The next customer at a player's counter: after something on another counter that nobody else is after. */
function nextCustomer(state: LostState, room: Room, playerId: PlayerId, rng: Rng, now: number): LostCustomer | null {
  const wanted = wantedNow(state)
  const choices = activeOf(room, state.players)
    .filter(id => id !== playerId)
    .flatMap(holderId => (state.counters[holderId] ?? []).filter(itemId => !wanted.has(itemId)).map(itemId => ({ holderId, itemId })))
  if (choices.length === 0)
    return null
  const choice = rng.pick(choices)
  return { id: state.customersSoFar, itemId: choice.itemId, holderId: choice.holderId, arrivedAt: now }
}

/** Gives a customer to every player in the room without one, and moves on any customer whose item has gone away. */
function fillCustomers(state: LostState, room: Room, rng: Rng, now: number): LostState {
  const active = new Set(activeOf(room, state.players))
  let next = state
  for (const playerId of state.players) {
    const current = next.customers[playerId]
    const stuck = current && !active.has(current.holderId)
    if (!active.has(playerId)) {
      if (current)
        next = { ...next, customers: { ...next.customers, [playerId]: null } }
      continue
    }
    if (current && !stuck)
      continue
    const cleared = { ...next, customers: { ...next.customers, [playerId]: null } }
    const customer = nextCustomer(cleared, room, playerId, rng, now)
    next = { ...cleared, customers: { ...cleared.customers, [playerId]: customer }, customersSoFar: cleared.customersSoFar + (customer ? 1 : 0) }
  }
  return next
}

function needsFilling(state: LostState, room: Room) {
  const active = new Set(activeOf(room, state.players))
  return state.players.some((playerId) => {
    const customer = state.customers[playerId]
    return active.has(playerId) ? !customer || !active.has(customer.holderId) : customer !== null
  })
}

/** Deals a shift's items onto the counters, then lets the first customers in. */
function openShift(state: LostState, shift: number, room: Room, ctx: Ctx): { state: LostState, room: Room } {
  const rolled = roll(room, 'lost')
  const families = ctx.content.games.lost.families
  const players = state.players.length
  const size = counterSizeFor(players, allItems(families).length, ctx)
  const items = rolled.rng.shuffle(pickItems(families, players * (size + 1), ctx.config.lost.shifts[shift].lookalikes, rolled.rng))
  const counters = Object.fromEntries(state.players.map((id, index) => [id, items.slice(index * size, (index + 1) * size).map(item => item.id)]))
  const pool = items.slice(players * size).map(item => item.id)
  const zeros = Object.fromEntries(state.players.map(id => [id, 0]))
  const opened: LostState = {
    ...state,
    phase: 'shift',
    shift,
    items,
    deal: { counters, pool },
    counters,
    pool,
    customers: Object.fromEntries(state.players.map(id => [id, null])),
    lockedUntil: { ...zeros },
    misses: Object.fromEntries(state.players.map(id => [id, null])),
    thanks: Object.fromEntries(state.players.map(id => [id, null])),
    before: { served: { ...state.served }, sent: { ...state.sent } },
    shiftTotals: state.shiftTotals.map((total, index) => index === shift ? 0 : total),
    mixUps: state.mixUps.map((total, index) => index === shift ? 0 : total),
    deadlineAt: later(ctx.config.lost.shiftMs, rolled.room, ctx),
  }
  return { state: fillCustomers(opened, rolled.room, rolled.rng, ctx.now), room: rolled.room }
}

export function startLost(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const families = ctx.content.games.lost.families
  if (allItems(families).length < players.length * (ctx.config.lost.minCounter + 1))
    throw new RoomError('not-now')
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const shifts = ctx.config.lost.shifts.length
  const game: LostState = {
    kind: 'lost',
    players,
    phase: 'intro',
    shift: 0,
    shifts,
    items: [],
    deal: { counters: {}, pool: [] },
    counters: {},
    pool: [],
    customers: {},
    customersSoFar: 0,
    lockedUntil: { ...zeros },
    misses: {},
    thanks: {},
    served: { ...zeros },
    sent: { ...zeros },
    before: { served: { ...zeros }, sent: { ...zeros } },
    shiftTotals: Array.from({ length: shifts }, () => 0),
    mixUps: Array.from({ length: shifts }, () => 0),
    deadlineAt: later(ctx.config.room.introMs, room, ctx),
  }
  return { ...room, status: 'playing', pausedBy: null, game }
}

/** The shift is over: a break to see the total, or the results after the last one. */
function closeShift(state: LostState, room: Room, ctx: Ctx): LostState {
  const closed = { ...state, customers: Object.fromEntries(state.players.map(id => [id, null])) }
  if (state.shift + 1 < state.shifts)
    return { ...closed, phase: 'break', deadlineAt: later(ctx.config.lost.breakMs, room, ctx) }
  return { ...closed, phase: 'results', deadlineAt: 0 }
}

const open = (state: LostState, ctx: Ctx) => state.phase === 'shift' && ctx.now < state.deadlineAt + ctx.config.lost.sendGraceMs

/**
 * A player sends an item from their counter to another player. If that player's customer wanted it, the customer is
 * served, the sender's counter is topped up from the back room and the next customer walks in. If not, the item
 * comes back and the sender waits a moment.
 */
export function lostSend(state: LostState, room: Room, playerId: PlayerId, message: { itemId: string, to: PlayerId }, ctx: Ctx): Step {
  if (!open(state, ctx) || !state.players.includes(playerId) || !state.players.includes(message.to) || message.to === playerId)
    throw new RoomError('not-now')
  if (!(state.counters[playerId] ?? []).includes(message.itemId) || ctx.now < (state.lockedUntil[playerId] ?? 0))
    throw new RoomError('not-now')
  const customer = state.customers[message.to]
  if (!customer || customer.itemId !== message.itemId) {
    return {
      ...state,
      lockedUntil: { ...state.lockedUntil, [playerId]: ctx.now + ctx.config.lost.wrongLockMs },
      misses: { ...state.misses, [playerId]: { at: ctx.now, itemId: message.itemId, to: message.to } },
      mixUps: state.mixUps.map((total, index) => index === state.shift ? total + 1 : total),
    }
  }
  const rolled = roll(room, 'lost')
  const [refill, ...rest] = rolled.rng.shuffle(state.pool)
  const counter = state.counters[playerId].filter(id => id !== message.itemId)
  const served: LostState = {
    ...state,
    counters: { ...state.counters, [playerId]: refill ? [...counter, refill] : counter },
    // The item goes home with its owner; the back room keeps the rest, and gets it back for later.
    pool: [...rest, message.itemId],
    customers: { ...state.customers, [message.to]: null },
    thanks: { ...state.thanks, [message.to]: { at: ctx.now, itemId: message.itemId, from: playerId } },
    served: { ...state.served, [message.to]: (state.served[message.to] ?? 0) + 1 },
    sent: { ...state.sent, [playerId]: (state.sent[playerId] ?? 0) + 1 },
    shiftTotals: state.shiftTotals.map((total, index) => index === state.shift ? total + 1 : total),
  }
  return { state: fillCustomers(served, rolled.room, rolled.rng, ctx.now), room: rolled.room }
}

/** A player gives up on their customer. The next one walks in, and the player loses a moment. */
export function lostSkip(state: LostState, room: Room, playerId: PlayerId, message: { customer: number }, ctx: Ctx): Step {
  const customer = state.customers[playerId]
  if (!open(state, ctx) || !customer || customer.id !== message.customer || ctx.now < (state.lockedUntil[playerId] ?? 0))
    throw new RoomError('not-now')
  const rolled = roll(room, 'lost')
  const cleared: LostState = {
    ...state,
    customers: { ...state.customers, [playerId]: null },
    lockedUntil: { ...state.lockedUntil, [playerId]: ctx.now + ctx.config.lost.skipLockMs },
  }
  return { state: fillCustomers(cleared, rolled.room, rolled.rng, ctx.now), room: rolled.room }
}

export function lostTick(state: LostState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro' && ctx.now >= state.deadlineAt)
    return openShift(state, 0, room, ctx)
  if (state.phase === 'break' && ctx.now >= state.deadlineAt)
    return openShift(state, state.shift + 1, room, ctx)
  if (state.phase !== 'shift')
    return state
  if (ctx.now >= state.deadlineAt + ctx.config.lost.sendGraceMs)
    return closeShift(state, room, ctx)
  // Someone left or came back: customers after their items go elsewhere, and they get (or lose) a customer.
  if (!needsFilling(state, room))
    return state
  const rolled = roll(room, 'lost')
  return { state: fillCustomers(state, rolled.room, rolled.rng, ctx.now), room: rolled.room }
}

/** The host skips the intro or the break. A shift runs its course. */
export function lostNext(state: LostState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro')
    return openShift(state, 0, room, ctx)
  if (state.phase === 'break')
    return openShift(state, state.shift + 1, room, ctx)
  throw new RoomError('not-now')
}

/**
 * After a pause a shift starts again from its first deal, with its count back to nothing: a pause should not give
 * the room longer to beat its last shift. Intro and break get their time again.
 */
export function lostRestartTimers(state: LostState, room: Room, ctx: Ctx): LostState {
  if (state.phase === 'intro')
    return { ...state, deadlineAt: later(ctx.config.room.introMs, room, ctx) }
  if (state.phase === 'break')
    return { ...state, deadlineAt: later(ctx.config.lost.breakMs, room, ctx) }
  if (state.phase !== 'shift')
    return state
  const zeros = Object.fromEntries(state.players.map(id => [id, 0]))
  return {
    ...state,
    counters: state.deal.counters,
    pool: state.deal.pool,
    // The customers come back in on the next tick.
    customers: Object.fromEntries(state.players.map(id => [id, null])),
    lockedUntil: { ...zeros },
    misses: Object.fromEntries(state.players.map(id => [id, null])),
    thanks: Object.fromEntries(state.players.map(id => [id, null])),
    served: { ...state.before.served },
    sent: { ...state.before.sent },
    shiftTotals: state.shiftTotals.map((total, index) => index === state.shift ? 0 : total),
    mixUps: state.mixUps.map((total, index) => index === state.shift ? 0 : total),
    deadlineAt: later(ctx.config.lost.shiftMs, room, ctx),
  }
}

/** During a shift the room also looks in every few seconds, for customers whose item has left with its holder. */
export function lostWakeAt(state: LostState, ctx: Ctx): number {
  if (state.phase !== 'shift')
    return state.deadlineAt
  const { sendGraceMs, checkMs } = ctx.config.lost
  return Math.min(state.deadlineAt + sendGraceMs, (Math.floor(ctx.now / checkMs) + 1) * checkMs)
}

/** Room points: right items sent and customers served at your counter. Then right items sent breaks a tie. */
export function lostRanking(state: LostState, ctx: Pick<Ctx, 'config'>): LostRank[] {
  const { sendPoints, servePoints } = ctx.config.lost
  const rows = state.players.map((playerId) => {
    const sent = state.sent[playerId] ?? 0
    const served = state.served[playerId] ?? 0
    return { playerId, sent, served, score: sent * sendPoints + served * servePoints }
  })
  return rankBy(rows, row => [row.score, row.sent])
}
