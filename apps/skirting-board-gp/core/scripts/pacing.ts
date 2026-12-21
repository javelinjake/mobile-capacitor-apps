/**
 * Plays the opening with a pretend player and prints when each thing happens: `pnpm pacing [minutes]`.
 *
 * The player taps at a steady speed, catches most batteries, and buys whatever is affordable: the next track first,
 * then the cheapest upgrade. The `active` row is the one to tune for: something new or worth buying should never be
 * more than about half a minute away in the first ten minutes.
 */
import type { EconomyState } from '../src'
import process from 'node:process'
import { DEFAULT_BALANCE as BALANCE, batteryNow, buildTrack, buy, catchBattery, creditsPerMs, newEconomy, nextTrack, offers, settle, tap, tapValue } from '../src'

const STEP = 100

interface Row { at: number, what: string }

export interface Playthrough {
  rows: Row[]
  purchases: number[]
  tracks: Record<string, number>
  state: EconomyState
}

/** `saves`: whether the player stops buying upgrades once the next track is most of the way paid for. Plenty never do. */
export function play(tapsPerSecond: number, minutes: number, seed = 7, saves = true): Playthrough {
  let state = newEconomy(BALANCE, seed)
  const rows: Row[] = []
  const purchases: number[] = []
  const tracks: Record<string, number> = {}
  const seen = new Set<string>()
  let owed = 0
  for (let at = 0; at < minutes * 60_000; at += STEP) {
    state = settle(state, BALANCE, STEP).state
    owed += tapsPerSecond * STEP / 1000
    while (owed >= 1) {
      owed--
      const result = tap(state, BALANCE)
      state = result.state
      if (result.turbo && !seen.has('turbo')) {
        seen.add('turbo')
        rows.push({ at, what: 'first turbo' })
      }
    }
    const battery = batteryNow(state, BALANCE)
    if (battery && tapsPerSecond > 0 && battery.leftMs < BALANCE.battery.staysMs - 2000)
      state = catchBattery(state, BALANCE, battery.serial).state
    for (const offer of offers(state, BALANCE)) {
      if (!seen.has(offer.id)) {
        seen.add(offer.id)
        rows.push({ at, what: `${offer.id} shown` })
      }
    }
    // One purchase a step: a finger buys one thing at a time.
    const next = nextTrack(state, BALANCE)
    if (next && !seen.has(next.id)) {
      seen.add(next.id)
      rows.push({ at, what: `${next.id} shown (${next.price})` })
    }
    const built = next ? buildTrack(state, BALANCE, next.id) : null
    if (next && built?.ok) {
      const income = creditsPerMs(state, BALANCE) * 1000
      state = built.state
      purchases.push(at)
      tracks[next.id] = at
      rows.push({ at, what: `BUILD ${next.id}  cars ${state.phase.length}  ${Math.round(income)}/s + tap ${tapValue(state, BALANCE)}` })
      continue
    }
    // Saving for a track that is nearly in reach beats another small level.
    if (saves && next && state.coins > next.price * 0.6)
      continue
    // Someone who never taps has no use for a better tap until a crew taps for them.
    const useful = tapsPerSecond > 0 || state.track > 0
    const cheapest = offers(state, BALANCE).filter(offer => offer.affordable && (useful || offer.id !== 'tap')).sort((a, b) => a.price! - b.price!)[0]
    const bought = cheapest ? buy(state, BALANCE, cheapest.id, cheapest.level) : null
    if (cheapest && bought?.ok) {
      state = bought.state
      purchases.push(at)
      if (cheapest.id === 'car' || cheapest.level === 0 || BALANCE.milestones.levels.includes(cheapest.level + 1))
        rows.push({ at, what: `${cheapest.id} ${cheapest.level + 1}` })
    }
  }
  return { rows, purchases, tracks, state }
}

export function longestGap(purchases: readonly number[], untilMs: number): { gap: number, at: number } {
  let longest = { gap: 0, at: 0 }
  let last = 0
  for (const at of [...purchases.filter(each => each < untilMs), untilMs]) {
    if (at - last > longest.gap)
      longest = { gap: at - last, at: last }
    last = at
  }
  return longest
}

function clock(ms: number) {
  return `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
}

if (process.argv[1]?.endsWith('pacing.ts')) {
  const minutes = Number(process.argv[2] ?? 15)
  for (const [name, speed, saves] of [['active', 5, true], ['active, never saves', 5, false], ['relaxed', 2.5, true], ['frantic', 9, true], ['hands off', 0, true]] as const) {
    const { rows, purchases, tracks, state } = play(speed, minutes, 7, saves)
    const gap = longestGap(purchases, 600_000)
    console.log(`\n${name}: ${speed} taps a second`)
    console.log(`  tracks ${Object.entries(tracks).map(([id, at]) => `${id} ${clock(at)}`).join(', ') || 'none'}; ${purchases.filter(at => at < 600_000).length} purchases in 10 min, longest wait ${Math.round(gap.gap / 1000)} s from ${clock(gap.at)}`)
    console.log(`  per minute: ${Array.from({ length: minutes }, (_, minute) => purchases.filter(at => Math.floor(at / 60_000) === minute).length).join(' ')}`)
    console.log(`  at the end: ${JSON.stringify(state.level)} ${Math.round(creditsPerMs(state, BALANCE) * 1000)}/s, tap ${tapValue(state, BALANCE)}, gross ${state.gross}`)
    if (speed === 5 && saves) {
      for (const row of rows)
        console.log(`  ${clock(row.at).padStart(6)}  ${row.what}`)
    }
  }
}
