import type { LandlordId, PubId } from '../landlords/types'
import type { MatId } from '../mats/types'
import type { Game } from '../run/game'
import { landlordsBeaten, matchesWon } from '../run/game'

export type DartsId = 'brass' | 'union' | 'feather' | 'disco'

export interface Darts {
  id: DartsId
  name: string
  /** The pub to win without missing the board. Brass comes with the game. */
  wonAt: PubId | null
}

/** They only change how the darts look. */
export const DARTS: readonly Darts[] = [
  { id: 'brass', name: 'Brass', wonAt: null },
  { id: 'union', name: 'Union', wonAt: 'anchor' },
  { id: 'feather', name: 'Feather', wonAt: 'lamb' },
  { id: 'disco', name: 'Disco', wonAt: 'crooked' },
]

/** What is kept when a run ends. Nothing is ever taken out of it. */
export interface Cabinet {
  /** Every mat ever picked. */
  mats: readonly MatId[]
  landlords: readonly LandlordId[]
  darts: readonly DartsId[]
  /** The most matches won in a run. */
  best: number
}

export const EMPTY_CABINET: Cabinet = { mats: [], landlords: [], darts: ['brass'], best: 0 }

function withMore<Id>(had: readonly Id[], found: readonly Id[]): readonly Id[] {
  const fresh = found.filter(id => !had.includes(id))
  return fresh.length > 0 ? [...had, ...fresh] : had
}

/** Puts what this run has found so far in the cabinet. The same cabinet back if there is nothing new. */
export function takeHome(cabinet: Cabinet, game: Game): Cabinet {
  const mats = withMore(cabinet.mats, game.run.mats)
  const landlords = withMore(cabinet.landlords, landlordsBeaten(game))
  const darts = withMore(cabinet.darts, DARTS.filter(({ wonAt }) => wonAt && game.cleanPubs.includes(wonAt)).map(({ id }) => id))
  const best = Math.max(cabinet.best, matchesWon(game))
  const isTheSame = mats === cabinet.mats && landlords === cabinet.landlords && darts === cabinet.darts && best === cabinet.best
  return isTheSame ? cabinet : { mats, landlords, darts, best }
}

/** What a run added to a cabinet as it was when the run started. */
export function newIn(before: Cabinet, game: Game): Pick<Cabinet, 'mats' | 'landlords' | 'darts'> {
  const after = takeHome(before, game)
  return {
    mats: after.mats.slice(before.mats.length),
    landlords: after.landlords.slice(before.landlords.length),
    darts: after.darts.slice(before.darts.length),
  }
}
