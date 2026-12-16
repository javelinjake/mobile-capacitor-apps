import type { Balance, EconomyState, LayoutId, TrackStep, UpgradeId } from '@ld/skirting-board-gp-core'
import { carRate, currentTrack, lapValue, nextMilestone, tapValue, upgradeCap } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { carNumber } from '../roster'

export const UPGRADE_LABEL: Record<UpgradeId, string> = { motor: 'Motors', tap: 'Tap power', car: 'New car', sponsor: 'Sponsors' }

export const LAYOUT_LABEL: Record<LayoutId, string> = { bedroom: 'Bedroom oval', flyover: 'Flyover', desk: 'Under the desk', hallway: 'Hallway' }

/** What the button that builds each circuit says. The first is there from the start. */
export const BUILD_LABEL: Record<LayoutId, string> = { bedroom: 'Bedroom oval', flyover: 'Build the flyover', desk: 'Go under the desk', hallway: 'Open the hallway' }

function withLevel(state: EconomyState, id: UpgradeId, level: number): EconomyState {
  return { ...state, level: { ...state.level, [id]: level } }
}

function lapSeconds(state: EconomyState, balance: Balance): string {
  return formatNumber(balance.lapWork / carRate(state, balance, 0) / 1000, { decimals: 2 })
}

/** What the next level of an upgrade changes, in a few words: the number now and the number after. */
export function effectOf(state: EconomyState, balance: Balance, id: UpgradeId): string {
  const after = withLevel(state, id, state.level[id] + 1)
  if (id === 'motor')
    return `Lap ${lapSeconds(state, balance)} → ${lapSeconds(after, balance)} s`
  if (id === 'tap')
    return `Tap ${formatCompact(tapValue(state, balance))} → ${formatCompact(tapValue(after, balance))}`
  if (id === 'sponsor')
    return `Lap pays ${formatCompact(lapValue(state, balance))} → ${formatCompact(lapValue(after, balance))}`
  return `#${carNumber(state.phase.length)} joins the race`
}

/** What a button says when there is nothing more to buy from it: for a full track, only until the next one is built. */
export function fullLabel(state: EconomyState, balance: Balance, id: UpgradeId): string {
  const full = id === 'car' && upgradeCap(state, balance, 'car') < balance.upgrades.car.cap
  return full ? `Track full: ${state.phase.length} cars` : 'Fully upgraded'
}

/** The doubling ahead of an upgrade: "×2 next" when the next level brings it, otherwise the level it comes at. */
export function milestoneLabel(balance: Balance, id: UpgradeId, level: number): { text: string, next: boolean } | null {
  const at = nextMilestone(balance, id, level)
  if (at === null)
    return null
  return at === level + 1 ? { text: '×2 next', next: true } : { text: `×2 at ${at}`, next: false }
}

/** What a circuit brings over the one in use. */
export function trackPerks(state: EconomyState, balance: Balance, next: TrackStep): string {
  const now = currentTrack(state, balance)
  const crew = now.crewTaps === 0 ? 'A crew taps for you' : `${next.crewTaps} crew taps a second`
  return `Pay ×${formatNumber(next.pay / now.pay)}  ·  ${next.cars} cars  ·  ${crew}`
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
