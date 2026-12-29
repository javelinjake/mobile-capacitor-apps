import type { Save, Thing } from '@ld/flea-market-core'
import { inPounds, inWords, isSame, keyOf, LAST_STEP, LINES, nameOf, nameWithin, personById, THINGS, usualPrice } from '@ld/flea-market-core'
import { useState } from 'react'
import { ThingPicture } from '@/components/art/ThingPicture'
import { COLUMN, Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { useSave } from '@/lib/save/game'

/** “Usually £20. You’ve sold four. The most anyone’s paid is £37, and it was Lady Blythe.” */
function sayAbout(thing: Thing, { soldOf, best }: Save): string {
  const key = keyOf(thing)
  const sold = soldOf[key] ?? 0
  const most = best[key]
  const usually = `Usually ${inPounds(usualPrice(thing))}.`
  if (sold === 0 || !most)
    return `${usually} You haven’t sold one yet.`
  return `${usually} You’ve sold ${inWords(sold)}. The most anyone’s paid is ${inPounds(most.price)}, and it was ${nameWithin(personById(most.who))}.`
}

/** How to get one you haven’t had. */
function sayHow({ step }: Thing): string {
  return step === 0 ? 'It turns up in the van sooner or later.' : `Two of the one before it make ${step === LAST_STEP ? 'this, the last of its line' : 'this'}.`
}

export function FoundScreen({ onBack }: { onBack: () => void }) {
  const save = useSave()
  const [chosen, setChosen] = useState<Thing | null>(() => THINGS.findLast(thing => save.found.includes(keyOf(thing))) ?? null)
  const isFound = (thing: Thing) => save.found.includes(keyOf(thing))

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Everything found" onBack={onBack} />
      <ScreenBody>
        <p className="px-1 text-[1.125rem] font-semibold leading-snug">Each row is one line. Two of anything make the next one along.</p>
        <ul className="mt-3 flex flex-col gap-1.5">
          {LINES.map((line, at) => (
            <li key={line.id}>
              <h2 className="only-said">{line.name}</h2>
              <ul className="grid grid-cols-6 gap-1.5">
                {THINGS.filter(thing => thing.line === at).map(thing => (
                  <li key={thing.step}>
                    <button
                      type="button"
                      className={`flex w-full flex-col items-center rounded-xl pb-1 ${isFound(thing) ? 'bg-base-100' : 'bg-base-100/50'} ${chosen && isSame(chosen, thing) ? 'space-picked' : ''}`}
                      aria-pressed={chosen !== null && isSame(chosen, thing)}
                      aria-label={isFound(thing) ? `${nameOf(thing)}, usually ${inPounds(usualPrice(thing))}` : `${line.name}, number ${thing.step + 1}, not found yet`}
                      onClick={() => setChosen(thing)}
                    >
                      <ThingPicture thing={thing} className={`aspect-square w-full p-1 ${isFound(thing) ? '' : 'unmet'}`} />
                      <span className="text-base font-bold leading-none tabular-nums">{isFound(thing) ? inPounds(usualPrice(thing)) : '?'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </ScreenBody>
      <div className={`${COLUMN} shrink-0 px-3 pb-4 pt-1`}>
        <section role="status" className="flex min-h-[7rem] items-center gap-3 rounded-2xl bg-base-100 px-3 py-2.5 shadow-md">
          {chosen
            ? (
                <>
                  <ThingPicture thing={chosen} className={`h-20 w-20 shrink-0 object-contain ${isFound(chosen) ? '' : 'unmet'}`} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[1.25rem] font-bold leading-tight">{isFound(chosen) ? nameOf(chosen) : 'Not found yet'}</h2>
                    <p className="mt-1 text-[1.0625rem] leading-snug text-quiet">{isFound(chosen) ? sayAbout(chosen, save) : sayHow(chosen)}</p>
                  </div>
                </>
              )
            : <p className="px-1 text-[1.125rem]">Nothing yet. Open the stall and get something out of the van.</p>}
        </section>
      </div>
    </Screen>
  )
}
