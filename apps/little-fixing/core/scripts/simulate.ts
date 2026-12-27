import process from 'node:process'
import { newSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { ALWAYS_WRONG, atTheEnd, balanceTable, BUILDS_THE_PLANS, BUYS_AND_FILLS, BUYS_EVERY_PRINTER, CARELESS, checkedTable, checkTargets, DOES_EVERY_QUEST, DOES_THE_LOT, FILL_IT_FOR_ME, GIVES_THINGS_AWAY, GOES_DOWN_THE_LINE, GOES_TO_THE_BEACH, HALF_THE_BOXES, HAS_A_GO, IGNORES_BOXES, KINDS, LAYS_AS_IT_COMES, LAZY, LOOKS_INTO_EVERYTHING, mapWalks, mayTable, measure, moneyTable, ONLY_REPAIRS, openedTable, ORDERS_THE_NIGHT_BEFORE, playAll, readingInMay, roughWalks, STAYS_FOR_MORE, summarise, TAKES_THINGS_APART, targetsTable, whyMoreParts, workingTable } from '../src/simulate'

/**
 * How long the game takes, when in the year things happen, whether there is work for every printer and how fast the money
 * comes in: for the spec's five kinds of player, for one who goes down the line as well, for two who are not so good at the
 * bench, for four who go about boxes in some other way, for one who orders filament the night before, for one who goes to
 * the beach some mornings, for one who never misses a go on the pier, for one who never misses a kerb day, for one who
 * looks into everything, for one who never picks the right plastic, for one who stays on after the ending for the next
 * chapter, for one who only does repairs, for two who do every side quest, for one who does half the boxes, for one who
 * builds the plans, and for one who does the lot. Read it after changing any price or time.
 *
 *   pnpm simulate             200 games each, a few minutes
 *   pnpm simulate 20          20 games each
 *   pnpm simulate 20 --maps   walking on the maps as they are drawn, and not on the rough distances
 *
 * The spec's own numbers are in brackets. It fails when one of the targets for the finished game is missed.
 */
const args = process.argv.slice(2)
const games = Number(args.find(arg => /^\d+$/.test(arg)) ?? 200)
const isOnMaps = args.includes('--maps')

const rough = roughWalks(village)
const walk = isOnMaps ? mapWalks(village, atTheEnd(village, newSave(1)), rough) : rough
const reading = readingInMay(village)
const kinds = [...KINDS, GOES_DOWN_THE_LINE, CARELESS, LAZY, LAYS_AS_IT_COMES, FILL_IT_FOR_ME, IGNORES_BOXES, ONLY_REPAIRS, HALF_THE_BOXES, BUYS_EVERY_PRINTER, BUYS_AND_FILLS, ORDERS_THE_NIGHT_BEFORE, GOES_TO_THE_BEACH, HAS_A_GO, TAKES_THINGS_APART, GIVES_THINGS_AWAY, LOOKS_INTO_EVERYTHING, ALWAYS_WRONG, ...DOES_EVERY_QUEST, STAYS_FOR_MORE, BUILDS_THE_PLANS, DOES_THE_LOT]
/** Only what is worked out from them is kept: two hundred games of everybody is a lot to hold on to. */
const played = kinds.map((kind) => {
  const all = playAll(village, walk, kind, games)
  return { summary: summarise(village, kind, all), measured: measure(village, kind, all, reading) }
})
const summaries = played.map(({ summary }) => summary)
const [first, ...rest] = played.map(({ measured }) => measured)
const checked = checkTargets([first!, ...rest])

// The other kinds go without something on purpose, and walk further for it.
const heldBy = summaries.filter(({ kind }) => kind === KINDS[0] || kind === LOOKS_INTO_EVERYTHING)

console.log(`${games} games each${isOnMaps ? ', on the maps' : ''}. The spec's numbers are in brackets.\n`)
console.log([balanceTable(summaries), ...whyMoreParts(summaries), openedTable(village, summaries), workingTable(village, summaries), moneyTable(summaries), mayTable(summaries, reading), ...heldBy.map(targetsTable), checkedTable(checked)].join('\n\n'))

if (checked.some(({ isHeld }) => !isHeld))
  process.exitCode = 1
