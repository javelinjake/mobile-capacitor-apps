import process from 'node:process'
import { createLocalReq, getPayload } from 'payload'
import { familyNumbers } from '../cms/family/numbers'
import config from '../payload.config'

// Answers the game's first question: do three in ten pass a piece on?
// `pnpm --filter @ld/api-mother-dough family:numbers` counts players who have had theirs a week. Pass another number of
// days to change that. It reads the database in DATABASE_URI, or the local one.

const daysAtLeast = Number(process.argv[2] ?? 7)
if (!Number.isFinite(daysAtLeast) || daysAtLeast < 0)
  throw new Error('Give a number of days, for example 7.')

const payload = await getPayload({ config })
const { players, gaveAPiece, pieceTakenHome, stillFeeding } = await familyNumbers(await createLocalReq({}, payload), { now: Date.now(), daysAtLeast })
const share = (count: number) => players === 0 ? '-' : `${Math.round(count / players * 100)}%`

console.table({
  [`Had one ${daysAtLeast} days or more`]: { players, share: '' },
  'Gave a piece away (wanted: 30%)': { players: gaveAPiece, share: share(gaveAPiece) },
  'Had a piece taken home': { players: pieceTakenHome, share: share(pieceTakenHome) },
  'Fed in the last fortnight': { players: stillFeeding, share: share(stillFeeding) },
})
process.exit(0)
