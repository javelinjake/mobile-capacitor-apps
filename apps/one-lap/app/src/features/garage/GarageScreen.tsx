import type { ColourId, Me } from '@ld/one-lap-core'
import { colourOf, COLOURS } from '@ld/one-lap-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CarPicture } from '@/components/CarPicture'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { problemWords } from '@/lib/race/refusal'
import { useMeChange } from '@/lib/race/use-crews'

/** Your car, very big, in whichever colour you like. */
export function GarageScreen({ me, hasGoldWing, onBack }: { me: Me, hasGoldWing: boolean, onBack: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const change = useMeChange()
  // The one just tapped shows at once, and goes back if it could not be saved.
  const [tapped, setTapped] = useState<ColourId | null>(null)
  const chosen = tapped ?? me.colour
  const hasSeason = me.seasons.length > 0

  function choose(colour: ColourId) {
    setTapped(colour)
    change.mutate({ colour }, {
      onError: error => toast.push(problemWords(error), 'error'),
      onSettled: () => setTapped(null),
    })
  }

  return (
    <Screen onBack={onBack}>
      <TitleBar title="Garage" onBack={onBack} />
      <ScreenBody className="!px-0">
        <div className="sand-stripes h-66 shrink-0 short:h-44">
          <div className="kerbs mx-auto h-full w-34.5 px-2.75">
            <div className="flex h-full items-center justify-center bg-tarmac py-5 text-paper short:py-3">
              <CarPicture colour={chosen} hasGoldWing={hasGoldWing} className="h-full" label={`Your car in ${colourOf(chosen).name}${hasGoldWing ? ', with the gold wing' : ''}`} />
            </div>
          </div>
        </div>
        <div className="px-4.5 pt-4">
          <h2 className="font-race text-[2rem] font-extrabold leading-none">{colourOf(chosen).name}</h2>
          <p className="mt-1 text-[1.0625rem] leading-snug">Every colour drives the same. Nothing here makes you faster.</p>
          <ul className="mt-4 grid grid-cols-4 gap-x-2.5 gap-y-4">
            {COLOURS.map(({ id, name, needsSeason }) => {
              const isLocked = needsSeason && !hasSeason
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={id === chosen}
                    aria-label={isLocked ? `${name}, comes with a season` : name}
                    className="group flex w-full cursor-pointer flex-col items-center gap-1.5 text-center text-[0.9375rem] font-semibold leading-tight"
                    onClick={() => (isLocked ? void navigate('/season') : choose(id))}
                  >
                    <span className="flex h-24.5 w-full items-center justify-center rounded-box bg-tile outline-you group-aria-pressed:outline-4 short:h-20">
                      <CarPicture colour={id} className="h-[72%]" />
                    </span>
                    {name}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-5 font-semibold">{hasSeason ? 'All eight are yours.' : 'Four are free. The rest come with a season.'}</p>
          {hasSeason ? null : <p className="text-center"><Link to="/season" className="btn btn-words">See the season</Link></p>}
        </div>
      </ScreenBody>
    </Screen>
  )
}
