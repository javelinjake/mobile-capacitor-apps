/**
 * How long the economy lasts: plays the balance forward for a few kinds of player and prints a Markdown table.
 *
 *   pnpm --filter @ld/skirting-board-gp-core pacing
 *
 * Players follow fixed habits so a change to the balance shows up as a change in the table. "Buys everything" means
 * MAX of each upgrade, Motor then Sponsor then Track, every second they are playing.
 */
import type { Balance, EconomyState, ProjectId } from '../src'
import process from 'node:process'
import { award, buy, DEFAULT_BALANCE, moveHouse, newEconomy, PROJECT_IDS, projectPrice, research, settle, UPGRADE_IDS, upgradePrice } from '../src'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const minutes = (ms: number) => `${(ms / MINUTE).toFixed(1)} min`
const seconds = (ms: number) => `${Math.round(ms / SECOND)} s`
const days = (ms: number | null) => (ms === null ? 'not within the run' : `day ${Math.ceil(ms / DAY)}`)

function buyEverything(state: EconomyState, balance: Balance): { state: EconomyState, bought: number } {
  let bought = 0
  for (const id of UPGRADE_IDS) {
    const result = buy(state, balance, { id, quantity: 'max' })
    if (result.ok) {
      state = result.state
      bought += result.count
    }
  }
  return { state, bought }
}

const allCapped = (state: EconomyState, balance: Balance) => UPGRADE_IDS.every(id => state.run.level[id] >= balance.upgrades[id].cap)

/** House 1, played without a break and without moving: when purchases come, everything is bought, and Moving Day opens. */
function activeHouse(balance: Balance) {
  let state = newEconomy(balance)
  let firstPurchase: number | null = null
  let lastPurchase = 0
  let longestWait = 0
  let everything: number | null = null
  let movingDay: number | null = null
  for (let elapsed = SECOND; elapsed <= DAY && (everything === null || movingDay === null); elapsed += SECOND) {
    state = settle(state, balance, SECOND).state
    const result = buyEverything(state, balance)
    state = result.state
    if (result.bought > 0) {
      firstPurchase ??= elapsed
      longestWait = Math.max(longestWait, elapsed - lastPurchase)
      lastPurchase = elapsed
    }
    if (everything === null && allCapped(state, balance))
      everything = elapsed
    if (movingDay === null && award(state, balance) > 0)
      movingDay = elapsed
  }
  return { firstPurchase, longestWait, everything, movingDay }
}

/** A new game left alone for one night. */
function oneNight(balance: Balance, hours: number) {
  const { state } = settle(newEconomy(balance), balance, hours * HOUR, 'away')
  return { laps: state.run.laps, credits: state.run.coins, award: award(state, balance) }
}

/** Researches the cheapest project it can, until it can afford none. */
function researchAll(state: EconomyState, balance: Balance): EconomyState {
  for (;;) {
    const open = PROJECT_IDS.filter(id => state.research[id] < balance.research[id].cap && projectPrice(state, balance, id) <= state.bank)
    if (open.length === 0)
      return state
    const cheapest = open.reduce<ProjectId>((best, id) => (projectPrice(state, balance, id) < projectPrice(state, balance, best) ? id : best), open[0]!)
    const result = research(state, balance, cheapest)
    if (!result.ok)
      return state
    state = result.state
  }
}

/**
 * A player who opens the game at 08:00, 12:00, 18:00 and 22:00 for three minutes, buys everything while there, and
 * moves house whenever the award is at its most.
 */
function checkIns(balance: Balance, maxDays: number) {
  const visits = [8, 12, 18, 22].map(hour => hour * HOUR)
  const visitLength = 3 * MINUTE
  let state = newEconomy(balance)
  let clock = visits[0]!
  let allResearch: number | null = null
  let hundred: number | null = null
  let idleCheckIns = 0
  let checkInsWithPurchase = 0
  let total = 0
  for (let day = 0; day < maxDays; day++) {
    for (const visit of visits) {
      const at = day * DAY + visit
      state = settle(state, balance, at - clock, 'away').state
      clock = at
      let spent = 0
      for (let second = 0; second < visitLength / SECOND; second++) {
        state = settle(state, balance, SECOND).state
        const result = buyEverything(state, balance)
        state = result.state
        spent += result.bought
      }
      clock += visitLength
      total++
      if (spent > 0)
        checkInsWithPurchase++
      else
        idleCheckIns++
      if (award(state, balance) >= balance.moving.maxAward) {
        const moved = moveHouse(state, balance, state.moves)
        if (moved.ok)
          state = researchAll(moved.state, balance)
      }
      if (allResearch === null && PROJECT_IDS.every(id => state.research[id] >= balance.research[id].cap))
        allResearch = clock
      if (hundred === null && state.earned >= 100)
        hundred = clock
    }
  }
  return { allResearch, hundred, checkInsWithPurchase, total, idleCheckIns, moves: state.moves }
}

/** A late house with all 20 cars, every research rank and every upgrade: what a minute earns and what the upgrades cost. */
function lateHouse(balance: Balance) {
  const state = newEconomy(balance)
  const full: EconomyState = {
    ...state,
    earned: 100,
    research: { launch: balance.research.launch.cap, draft: balance.research.draft.cap, sponsor_plus: balance.research.sponsor_plus.cap },
    run: {
      ...state.run,
      laps: 0,
      phase: Array.from({ length: balance.maxField }, () => 0),
      slotLaps: Array.from({ length: balance.maxField }, () => 0),
      level: { motor: balance.upgrades.motor.cap, sponsor: balance.upgrades.sponsor.cap, track: balance.upgrades.track.cap },
    },
  }
  const minute = settle(full, balance, MINUTE).credits
  let cost = 0
  for (const id of UPGRADE_IDS) {
    for (let level = 0; level < balance.upgrades[id].cap; level++)
      cost += upgradePrice(balance, id, level)
  }
  return { minute, cost }
}

const balance = DEFAULT_BALANCE
const maxDays = Number(process.argv[2] ?? 30)
const active = activeHouse(balance)
const night = oneNight(balance, 8)
const habit = checkIns(balance, maxDays)
const late = lateHouse(balance)

const rows: [string, string][] = [
  ['Active player, house 1: first purchase', active.firstPurchase === null ? 'never' : seconds(active.firstPurchase)],
  ['Active player, house 1: longest wait between purchases', seconds(active.longestWait)],
  ['Active player, house 1: every upgrade bought', active.everything === null ? 'not within a day' : minutes(active.everything)],
  ['Active player, house 1: Moving Day', active.movingDay === null ? 'not within a day' : minutes(active.movingDay)],
  ['One 8-hour night on a new game', `${night.laps.toLocaleString('en-GB')} laps, ${night.credits.toLocaleString('en-GB')} credits, ${night.award} blueprints`],
  ['Four 3-minute check-ins a day: every research rank', days(habit.allResearch)],
  ['Four 3-minute check-ins a day: 100 blueprints earned', days(habit.hundred)],
  [`Four 3-minute check-ins a day: check-ins with nothing to buy, over ${maxDays} days`, `${habit.idleCheckIns} of ${habit.total}`],
  ['Fully upgraded late house, 20 cars: credits a minute', late.minute.toLocaleString('en-GB')],
  ['Every upgrade in one house costs', late.cost.toLocaleString('en-GB')],
]

process.stdout.write(`## Pacing, balance v${balance.version}\n\n| Measured | Result |\n| --- | --- |\n`)
for (const [label, value] of rows)
  process.stdout.write(`| ${label} | ${value} |\n`)
