import type { DartsId } from '@ld/treble-top-core'
import { useGoBack } from '@ld/app-kit/router'
import { DARTS, dartsChosen, LANDLORDS, MATS } from '@ld/treble-top-core'
import { useNavigate } from 'react-router'
import { BeerMat } from '@/components/art/BeerMat'
import { Dart } from '@/components/art/Dart'
import { Face } from '@/components/art/Face'
import { PartHeading, Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { ALL_MATS } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'

const MATS_SHOWN = 6

/** Everything that is kept when a run ends. */
export function CabinetScreen() {
  const { cabinet, darts } = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Trophy cabinet" onBack={goBack} />
      <ScreenBody className="gap-6">
        <section>
          <PartHeading>Landlords beaten</PartHeading>
          <ul className="mt-3 grid grid-cols-3 gap-x-2.5 gap-y-3">
            {LANDLORDS.map(({ id, name }) => {
              const isBeaten = cabinet.landlords.includes(id)
              return (
                <li key={id} className="text-center">
                  <Face landlord={id} isKnown={isBeaten} className="mx-auto h-[5.75rem] w-[5.75rem]" />
                  <p className={`mt-1.5 text-base ${isBeaten ? 'font-bold' : ''}`}>{isBeaten ? name : 'Not yet'}</p>
                </li>
              )
            })}
          </ul>
        </section>
        <section>
          <PartHeading>Darts</PartHeading>
          <div role="radiogroup" aria-label="Darts to throw" className="mt-3 grid grid-cols-4 gap-2.5">
            {DARTS.map(({ id, name }) => (
              <DartsChoice key={id} id={id} name={name} isEarned={cabinet.darts.includes(id)} isChosen={darts === id} />
            ))}
          </div>
          <p className="mt-2.5 text-base text-soft">Win a pub without missing to earn more.</p>
        </section>
        <section>
          <PartHeading>Beer mats found</PartHeading>
          <p className="mt-1 text-[1.0625rem]">{`${cabinet.mats.length} of ${MATS.length}. New ones turn up in every run.`}</p>
          <div className="mt-2.5 flex gap-1.5">
            {(cabinet.mats.length > 0 ? cabinet.mats.slice(-MATS_SHOWN) : MATS.slice(0, MATS_SHOWN).map(({ id }) => id)).map(id => (
              <BeerMat key={id} mat={id} isFound={cabinet.mats.length > 0} className="h-[3.25rem] w-[3.25rem]" />
            ))}
          </div>
        </section>
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-main w-full" onClick={() => void navigate(ALL_MATS)}>See all the mats</button>
      </ScreenActions>
    </Screen>
  )
}

function DartsChoice({ id, name, isEarned, isChosen }: { id: DartsId, name: string, isEarned: boolean, isChosen: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      aria-label={isEarned ? name : `${name}, not won yet`}
      disabled={!isEarned}
      className={`flex flex-col items-center rounded-2xl bg-panel pb-2 pt-2.5 ${isChosen ? 'outline-4 outline-gold' : ''}`}
      onClick={() => game.change(save => dartsChosen(save, id))}
    >
      <Dart darts={id} className={`h-[5.75rem] w-10 ${isEarned ? '' : 'opacity-35 grayscale'}`} />
      <span className="text-[0.9375rem] font-semibold">{name}</span>
    </button>
  )
}
