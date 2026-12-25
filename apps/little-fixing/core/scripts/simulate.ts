import process from 'node:process'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { atTheEnd, balanceTable, KINDS, LOOKS_INTO_EVERYTHING, mapWalks, openedTable, ORDERS_THE_NIGHT_BEFORE, roughWalks, simulate, targetsTable, whyMoreParts } from '../src/simulate'

/**
 * How long the game takes, for the spec's five kinds of player, one who orders filament the night before, and one who
 * looks into everything. Read it after changing any price or time.
 *
 *   pnpm simulate             200 games each, a bit over a minute
 *   pnpm simulate 20          20 games each
 *   pnpm simulate 20 --maps   walking on the maps as they are drawn, and not on the rough distances
 *
 * It isn't pass or fail. The spec's own numbers are in brackets.
 */
const args = process.argv.slice(2)
const games = Number(args.find(arg => /^\d+$/.test(arg)) ?? 200)
const isOnMaps = args.includes('--maps')

const rough = roughWalks(village)
const walk = isOnMaps ? mapWalks(village, atTheEnd(village, newSave(1)), rough) : rough
const summaries = [...KINDS, ORDERS_THE_NIGHT_BEFORE, LOOKS_INTO_EVERYTHING].map(kind => simulate(village, walk, kind, games))

console.log(`${games} games each${isOnMaps ? ', on the maps' : ''}. The spec's numbers are in brackets.\n`)
console.log([balanceTable(summaries), ...whyMoreParts(summaries), openedTable(village, summaries), targetsTable(summaries[0]!), targetsTable(summaries.at(-1)!)].join('\n\n'))
