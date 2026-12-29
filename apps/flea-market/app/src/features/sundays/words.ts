import type { FairResult, TableRow } from '@ld/flea-market-core'
import { inPounds, inWords, nameWithin, personById } from '@ld/flea-market-core'

/** “Sold nine, lost one” */
export function sayTally({ sold, walked }: Pick<FairResult, 'sold' | 'walked'>): string {
  if (sold === 0)
    return 'Sold nothing'
  return walked === 0 ? `Sold ${inWords(sold)}` : `Sold ${inWords(sold)}, lost ${inWords(walked)}`
}

/** What there is to say about how somebody did. Whoever got the best price of all has it said. */
export function sayRow(row: FairResult, rows: readonly FairResult[]): string {
  if (row.tookEveryFirstOffer)
    return 'Took the first offer every time'
  const most = Math.max(...rows.map(({ best }) => best?.price ?? 0))
  if (row.best && row.best.price === most)
    return `Got ${inPounds(row.best.price)} out of ${nameWithin(personById(row.best.who))}`
  return sayTally(row)
}

/** The same row again, for a list. */
export const keyOfRow = ({ name, isMe, takings, sold }: TableRow) => `${String(isMe)} ${name} ${takings} ${sold}`
