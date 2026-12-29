export { scrapPrice } from './day/play'
/**
 * Flea Market’s rules. Pure TypeScript: no React, Capacitor or Payload, and no Math.random or Date.now().
 * The app plays with them and the api checks a Sunday with them, so the takings always match.
 *
 * Nothing exported from here gives away a customer’s top price before they have bought something. A day is a `SealedDay`.
 */
export { lookAt, playDay, salesOf, type SealedDay } from './day/sealed'
export { type Happened, type Move, type Place, PLACES, type Sale } from './day/types'
export { type CustomerView, lastWords, type StallView } from './day/view'
export { FREE_JOBS, type Job, type JobId, JOBS } from './goods/jobs'
export { canPair, type Held, isSame, keyOf, LAST_STEP, type Line, type LineId, LINES, nameOf, type Thing, type ThingKey, THINGS, usualPrice } from './goods/things'
export { STALL } from './numbers'
export { PEOPLE, personById, type PersonFacts } from './people/facts'
export type { PersonId } from './people/types'
export { decodeSave } from './save/decode'
export { canPlayFair, fairFaced, fairOpened, fairPackedUp, fairTapped } from './save/fairs'
export { firstGame } from './save/first-game'
export { allSales, canDoNextJob, faced, jobPaidFor, morningCame, needsUnlock, nextJob, packedUp, stallOpened, tapped, unlock } from './save/progress'
export { type Facing, type FairGo, FIRST_SETTINGS, newSave, type Night, type Save, SAVE_VERSION, type Settings } from './save/save'
export { compareFairs, type FairResult, isOnSomewhere, playFair, resultOf, RULES, startFair } from './sunday/fair'
export { readMoves, writeMoves } from './sunday/moves'
export { TABLE, type TableRefusal, type TableRow, type TablesResponse, type TableView, tidyName } from './sunday/tables'
export { favouredOn, isSunday, lastSunday, nextSunday, themeOf } from './sunday/theme'
export * from './words/words'
