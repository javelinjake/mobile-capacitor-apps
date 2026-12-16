import type { Balance, EconomyState, LayoutId, UpgradeId } from '@ld/skirting-board-gp-core'
import { gateLaps, layoutFor } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { carNumber } from '../roster'

export const UPGRADE_LABEL: Record<UpgradeId, string> = { motor: 'Motor', sponsor: 'Sponsor', track: 'Track' }

/** What each upgrade does, in a line. */
export const UPGRADE_HINT: Record<UpgradeId, string> = {
  motor: 'Every car laps faster.',
  sponsor: 'Every lap pays more.',
  track: 'Every lap pays more, by a share.',
}

/** What each gate opens, by its id in the balance. */
export const GATE_LABEL: Record<string, string> = {
  bedroom: 'Bedroom',
  duel: 'A rival car',
  flyover: 'Flyover',
  hallway: 'Hallway',
  study: 'Study',
  lounge: 'Lounge',
  kitchen: 'Kitchen',
  stairs: 'Stairs',
  garage: 'Garage',
  garden: 'Garden',
  moving_day: 'Moving Day',
}

/** Gates this build draws. Later ones still add their cars; their rooms come in a later build. */
export const BUILT_GATES = new Set(['bedroom', 'duel', 'flyover', 'hallway'])

export const LAYOUT_LABEL: Record<LayoutId, string> = { bedroom: 'Bedroom oval', flyover: 'Bedroom flyover', hallway: 'Bedroom and hallway' }

const ROMAN: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]

/** Upgrade levels as the spec writes them: Motor I, Track XII. */
export function roman(value: number): string {
  let left = Math.max(0, Math.floor(value))
  let text = ''
  for (const [size, letters] of ROMAN) {
    while (left >= size) {
      text += letters
      left -= size
    }
  }
  return text || '0'
}

export interface NextGate {
  id: string
  label: string
  /** Team laps it opens at. */
  target: number
  /** Whether this build draws it. */
  built: boolean
}

/** The next thing team laps open, or null once every gate in the house is reached. */
export function nextGate(state: EconomyState, balance: Balance): NextGate | null {
  const index = state.run.stage + 1
  const gate = balance.gates[index]
  if (!gate)
    return null
  return { id: gate.id, label: GATE_LABEL[gate.id] ?? gate.id, target: gateLaps(state, balance, index), built: BUILT_GATES.has(gate.id) }
}

/** The route the race is drawn on. */
export function currentLayout(state: EconomyState, balance: Balance): LayoutId {
  return layoutFor(state.run.stage, balance.gates)
}

/** The sign on the hallway wall naming the next room this build does not draw, or null. */
export function placeholderSign(state: EconomyState, balance: Balance): string | null {
  if (currentLayout(state, balance) !== 'hallway')
    return null
  const upcoming = balance.gates.slice(state.run.stage + 1).find(gate => !BUILT_GATES.has(gate.id) && gate.id !== 'moving_day')
  if (!upcoming)
    return 'MORE ROOMS · NEXT BUILD'
  const index = balance.gates.indexOf(upcoming)
  return `${(GATE_LABEL[upcoming.id] ?? upcoming.id).toUpperCase()} · ${formatNumber(gateLaps(state, balance, index))} LAPS`
}

export interface TowerRow {
  slot: number
  number: string
  position: number
  laps: number
  /** Milliseconds one lap takes this car at its pace. */
  lapMs: number
  /** Time behind the leader, or null for the leader. */
  gapMs: number | null
  inPits: boolean
}

/** The running order: furthest travelled first, with each car's time behind the leader at its own pace. */
export function towerRows(state: EconomyState, balance: Balance, rates: readonly number[]): TowerRow[] {
  const { phase, slotLaps } = state.run
  const travelled = phase.map((value, slot) => slotLaps[slot]! * balance.lapWork + value)
  const order = phase.map((_, slot) => slot).sort((a, b) => travelled[b]! - travelled[a]! || a - b)
  const leader = travelled[order[0]!]!
  return order.map((slot, index) => ({
    slot,
    number: carNumber(slot),
    position: index + 1,
    laps: slotLaps[slot]!,
    lapMs: balance.lapWork / rates[slot]!,
    gapMs: index === 0 ? null : (leader - travelled[slot]!) / rates[slot]!,
    inPits: phase[slot]! < 0,
  }))
}

/** A lap time: 12.000, or 1:27.348 past a minute. */
export function formatLapTime(ms: number): string {
  const whole = Math.round(ms)
  const minutes = Math.floor(whole / 60_000)
  const seconds = formatNumber((whole % 60_000) / 1000, { decimals: 3 })
  return minutes > 0 ? `${minutes}:${seconds.padStart(6, '0')}` : seconds
}

/** A gap behind the leader: +0.612, or +3L for a car three laps down (the tower's column is narrow). */
export function formatGap(ms: number, lapMs: number): string {
  if (ms >= lapMs)
    return `+${formatCompact(Math.floor(ms / lapMs))}L`
  return `+${formatNumber(ms / 1000, { decimals: 3 })}`
}

/** Time away, plainly: 45 s, 12 min, 2 h 14 min. */
export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60)
    return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60)
    return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest > 0 ? `${hours} h ${rest} min` : `${hours} h`
}

/** How long until the next car crosses the line (the next payout), at the pace now. A car in the pits counts from its start. */
export function nextLapMs(state: EconomyState, balance: Balance, rates: readonly number[]): number {
  let soonest = Number.POSITIVE_INFINITY
  state.run.phase.forEach((value, slot) => {
    const rate = rates[slot]!
    if (rate > 0)
      soonest = Math.min(soonest, (balance.lapWork - Math.max(0, value) + Math.max(0, -value)) / rate)
  })
  return soonest
}
