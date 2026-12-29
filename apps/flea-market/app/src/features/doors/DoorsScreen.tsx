import type { Save } from '@ld/flea-market-core'
import { allSales, countOf, inPounds, keyOf, nameWithin, oneOf, personById, THINGS } from '@ld/flea-market-core'
import { useEffect } from 'react'
import { HallFrame } from '@/components/hall/HallFrame'
import { ShareHall } from '@/components/ShareHall'
import { useSave } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'

/** “323 sales. Best was £261 from Lady Blythe, for a jukebox.” */
function sayAll(save: Save): string {
  const sales = `${countOf(allSales(save), 'sale')}.`
  const best = THINGS.flatMap((thing) => {
    const most = save.best[keyOf(thing)]
    return most ? [{ thing, ...most }] : []
  }).sort((a, b) => b.price - a.price)[0]
  return best ? `${sales} Best was ${inPounds(best.price)} from ${nameWithin(personById(best.who))}, for ${oneOf(best.thing)}.` : sales
}

/** All twelve done. The game carries on for as long as anybody likes. */
export function DoorsScreen({ onServe, onBack }: { onServe: () => void, onBack: () => void }) {
  const save = useSave()
  useEffect(() => playSound('bell'), [])

  return (
    <HallFrame
      onBack={onBack}
      actions={(
        <>
          <button type="button" className="btn btn-primary btn-main w-full" onClick={onServe}>Go and serve them</button>
          <ShareHall isQuiet />
        </>
      )}
    >
      <h1 className="big-words text-[2rem]">The doors are open</h1>
      <p className="mt-2 text-[1.1875rem] leading-snug">{`It took you ${countOf(save.openedOn ?? save.day, 'day')}. There’s a queue down the street, and Pat’s at the front of it, complaining.`}</p>
      <p className="mt-2 text-[1.125rem] leading-snug text-quiet">{sayAll(save)}</p>
    </HallFrame>
  )
}
