/**
 * Prints every race with each plan's time against the best, for tuning the numbers in `career/config.ts`:
 * `pnpm --filter @ld/skirting-board-gp-core races`. The tests hold the rules it is tuned to.
 */
import { DEFAULT_CAREER as CAREER, rankPlans, routeOf, runRace } from '../src'

const wins = new Map<string, number>()
for (const race of CAREER.races) {
  const ranked = rankPlans(CAREER, race)
  const best = ranked[0]!
  const metres = race.laps * routeOf(race, false).length
  for (const key of [best.plan.setup, `${race.room}:${best.plan.option}`])
    wins.set(key, (wins.get(key) ?? 0) + 1)
  const stops = runRace(CAREER, race, best.plan).stops.length
  console.log(`${race.id.padEnd(15)} ${race.laps} laps ${metres.toFixed(0).padStart(3)} m ${(best.ms / 1000).toFixed(1)} s stops ${stops}  ${ranked.map(({ plan, ms }) => `${plan.setup}${plan.option ? `/${plan.option}` : ''} ${ms === best.ms ? '' : `+${(100 * ms / best.ms - 100).toFixed(1)}%`}`).join('  ')}`)
}
console.log('\nbest plan in:', Object.fromEntries(wins))
