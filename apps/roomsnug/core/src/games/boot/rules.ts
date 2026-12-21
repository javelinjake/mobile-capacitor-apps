import type { Cell } from '@ld/utils/grid/shapes'
import type { Rng } from '@ld/utils/random/rng'
import type { Ctx } from '../../context'
import type { PlayerId, Room } from '../../types'
import type { Boot, BootItem, BootPosition, BootRank, BootState, BootVerdict, PackedItem } from './types'
import { fits, fitsAt, placeAt, rotate, takenBy } from '@ld/utils/grid/shapes'
import { timed } from '../../config'
import { roll, RoomError } from '../../context'
import { activeOf } from '../../players'
import { rankBy } from '../shared/ranking'

/**
 * It'll Fit in the Boot. Every player has a car boot with two small things already in it. Each pass, every boot is
 * handed a bigger item and passed to the next player, who has a few seconds to drag it in. Then each boot tries to
 * shut. Points for every item you got below the lid, and for every boot you helped pack that shuts.
 */

type Step = BootState | { state: BootState, room: Room }

const later = (ms: number, room: Room, ctx: Ctx) => ctx.now + timed(ms, room.extraTime, ctx.config)

/** The squares an item covers where it sits. */
export function cellsAt(cells: readonly Cell[], position: BootPosition): Cell[] {
  return placeAt(rotate(cells, position.rotation), position.x, position.y)
}

/** An item dealt in this game. */
export function itemOf(state: Pick<BootState, 'items'>, id: string): BootItem {
  const item = state.items.find(entry => entry.id === id)
  if (!item)
    throw new Error(`Boot item ${id} was not dealt.`)
  return item
}

/** The squares taken in a boot. */
export function takenIn(boot: Boot, state: Pick<BootState, 'items'>): Set<string> {
  return takenBy(boot.packed.map(item => cellsAt(itemOf(state, item.itemId).cells, item.position)))
}

/** Who packs boot `index` on `pass`: the boots move one player along each pass. */
export function packerOf(state: Pick<BootState, 'players'>, index: number, pass: number): PlayerId {
  return state.players[(index + pass) % state.players.length]
}

/** A small thing dropped somewhere in the boot, below the lid, any way round. */
function starterIn(packed: PackedItem[], item: BootItem, items: BootItem[], rng: Rng, ctx: Pick<Ctx, 'config'>): PackedItem | null {
  const { grid, lidRow } = ctx.config.boot
  const taken = takenIn({ id: '', ownerId: '', packed, dropped: [] }, { items })
  const rotation = rng.int(0, 3)
  const spots = fitsAt(rotate(item.cells, rotation), grid, taken).filter(spot => spot.y >= lidRow)
  if (spots.length === 0)
    return null
  const spot = rng.pick(spots)
  return { itemId: item.id, packedBy: null, pass: null, position: { ...spot, rotation } }
}

export function startBoot(room: Room, players: PlayerId[], ctx: Ctx): Room {
  const { items } = ctx.content.games.boot
  const { passCells, starters, starterMaxCells } = ctx.config.boot
  const pools = passCells.map(size => items.filter(item => item.cells.length === size))
  const small = items.filter(item => item.cells.length <= starterMaxCells)
  if (pools.some(pool => pool.length === 0) || small.length < starters)
    throw new RoomError('not-now')
  const rolled = roll(room, 'boot')
  const handed = pools.map((pool) => {
    const order = rolled.rng.shuffle(pool)
    return players.map((_, index) => order[index % order.length].id)
  })
  const dealt = new Set(handed.flat())
  const boots = players.map((ownerId, index): Boot => {
    const packed: PackedItem[] = []
    for (const item of rolled.rng.shuffle(small).slice(0, starters)) {
      dealt.add(item.id)
      const placed = starterIn(packed, item, items, rolled.rng, ctx)
      if (placed)
        packed.push(placed)
    }
    return { id: `boot-${index}`, ownerId, packed, dropped: [] }
  })
  const zeros = Object.fromEntries(players.map(id => [id, 0]))
  const game: BootState = {
    kind: 'boot',
    players,
    phase: 'intro',
    pass: 0,
    passes: passCells.length,
    boots,
    items: items.filter(item => dealt.has(item.id)),
    handed,
    placed: [],
    revealIndex: 0,
    deadlineAt: later(ctx.config.room.introMs, room, ctx),
    verdicts: [],
    scores: { ...zeros },
    below: { ...zeros },
  }
  return { ...rolled.room, status: 'playing', pausedBy: null, game }
}

function openPass(state: BootState, pass: number, room: Room, ctx: Ctx): BootState {
  return { ...state, phase: 'pack', pass, placed: [], deadlineAt: later(ctx.config.boot.placeMs, room, ctx) }
}

/** Every boot tries to shut. The points are worked out here and shown boot by boot. */
export function judgeBoots(state: Pick<BootState, 'boots' | 'players' | 'items'>, ctx: Pick<Ctx, 'config'>): { verdicts: BootVerdict[], below: Record<PlayerId, number> } {
  const { lidRow, itemPoints, shutPoints } = ctx.config.boot
  const below: Record<PlayerId, number> = Object.fromEntries(state.players.map(id => [id, 0]))
  const verdicts = state.boots.map((boot): BootVerdict => {
    const gained: Record<PlayerId, number> = {}
    const add = (id: PlayerId, points: number) => {
      gained[id] = (gained[id] ?? 0) + points
    }
    // Shutting means everything in: a thing left on the drive counts against it, or leaving something out would
    // always beat packing it with a bit sticking up.
    let shut = boot.dropped.length === 0
    for (const item of boot.packed) {
      const inside = cellsAt(itemOf(state, item.itemId).cells, item.position).every(([, y]) => y >= lidRow)
      shut &&= inside
      if (item.packedBy && inside) {
        add(item.packedBy, itemPoints)
        below[item.packedBy] = (below[item.packedBy] ?? 0) + 1
      }
    }
    if (shut) {
      for (const id of new Set(boot.packed.flatMap(item => item.packedBy ? [item.packedBy] : [])))
        add(id, shutPoints)
    }
    return { bootId: boot.id, shut, gained }
  })
  return { verdicts, below }
}

function closePass(state: BootState, room: Room, ctx: Ctx): BootState {
  const boots = state.boots.map((boot, index) => {
    const packer = packerOf(state, index, state.pass)
    if (state.placed.includes(packer))
      return boot
    return { ...boot, dropped: [...boot.dropped, { itemId: state.handed[state.pass][index], packedBy: packer, pass: state.pass }] }
  })
  const packed = { ...state, boots }
  if (state.pass + 1 < state.passes)
    return openPass(packed, state.pass + 1, room, ctx)
  const { verdicts, below } = judgeBoots(packed, ctx)
  const scores = { ...state.scores }
  for (const verdict of verdicts) {
    for (const [id, points] of Object.entries(verdict.gained))
      scores[id] = (scores[id] ?? 0) + points
  }
  return { ...packed, phase: 'reveal', placed: [], verdicts, scores, below, revealIndex: 0, deadlineAt: later(ctx.config.boot.revealMs, room, ctx) }
}

function afterReveal(state: BootState, room: Room, ctx: Ctx): BootState {
  if (state.revealIndex + 1 < state.boots.length)
    return { ...state, revealIndex: state.revealIndex + 1, deadlineAt: later(ctx.config.boot.revealMs, room, ctx) }
  return { ...state, phase: 'results', deadlineAt: 0 }
}

function everyonePlaced(state: BootState, room: Room) {
  const packers = state.boots.map((_, index) => packerOf(state, index, state.pass))
  const active = activeOf(room, packers)
  return active.length > 0 && active.every(id => state.placed.includes(id))
}

/** A player puts the item they were handed into the boot in front of them. Once a pass, and only where it fits. */
export function bootPlace(state: BootState, room: Room, playerId: PlayerId, message: { pass: number, bootId: string } & BootPosition, ctx: Ctx): BootState {
  if (state.phase !== 'pack' || message.pass !== state.pass || state.placed.includes(playerId))
    throw new RoomError('not-now')
  const index = state.boots.findIndex(boot => boot.id === message.bootId)
  if (index < 0 || packerOf(state, index, state.pass) !== playerId)
    throw new RoomError('not-now')
  const boot = state.boots[index]
  const position = { x: message.x, y: message.y, rotation: message.rotation }
  if (!fits(cellsAt(itemOf(state, state.handed[state.pass][index]).cells, position), ctx.config.boot.grid, takenIn(boot, state)))
    throw new RoomError('wont-fit')
  const item: PackedItem = { itemId: state.handed[state.pass][index], packedBy: playerId, pass: state.pass, position }
  const boots = state.boots.map((entry, at) => at === index ? { ...entry, packed: [...entry.packed, item] } : entry)
  const next = { ...state, boots, placed: [...state.placed, playerId] }
  return everyonePlaced(next, room) ? closePass(next, room, ctx) : next
}

export function bootTick(state: BootState, room: Room, ctx: Ctx): Step {
  const due = ctx.now >= state.deadlineAt
  if (state.phase === 'intro' && due)
    return openPass(state, 0, room, ctx)
  if (state.phase === 'pack' && (ctx.now >= state.deadlineAt + ctx.config.boot.placeGraceMs || everyonePlaced(state, room)))
    return closePass(state, room, ctx)
  if (state.phase === 'reveal' && due)
    return afterReveal(state, room, ctx)
  return state
}

/** The host skips the intro or a boot in the reveal. Packing gets its time. */
export function bootNext(state: BootState, room: Room, ctx: Ctx): Step {
  if (state.phase === 'intro')
    return openPass(state, 0, room, ctx)
  if (state.phase === 'reveal')
    return afterReveal(state, room, ctx)
  throw new RoomError('not-now')
}

export function bootRestartTimers(state: BootState, room: Room, ctx: Ctx): BootState {
  const base = { intro: ctx.config.room.introMs, pack: ctx.config.boot.placeMs, reveal: ctx.config.boot.revealMs, results: 0 }[state.phase]
  return base === 0 ? state : { ...state, deadlineAt: later(base, room, ctx) }
}

export function bootWakeAt(state: BootState, ctx: Ctx): number {
  return state.phase === 'pack' ? state.deadlineAt + ctx.config.boot.placeGraceMs : state.deadlineAt
}

/** The verdicts the room has seen so far: none while packing, one more each boot of the reveal, all at the end. */
export function shownVerdicts(state: BootState): BootVerdict[] {
  if (state.phase === 'reveal')
    return state.verdicts.slice(0, state.revealIndex + 1)
  return state.phase === 'results' ? state.verdicts : []
}

/** Most points first, then most items below the lid. During the reveal, only the boots shown so far count. */
export function bootRanking(state: BootState): BootRank[] {
  const verdicts = shownVerdicts(state)
  const final = state.phase === 'results'
  const rows = state.players.map(playerId => ({
    playerId,
    score: final ? state.scores[playerId] ?? 0 : verdicts.reduce((sum, verdict) => sum + (verdict.gained[playerId] ?? 0), 0),
    below: final ? state.below[playerId] ?? 0 : 0,
  }))
  return rankBy(rows, row => [row.score, row.below])
}
