import type { Regular } from '@ld/any-other-business-core'
import { REGULARS } from '@ld/any-other-business-core'
import { useGoBack } from '@ld/app-kit/router'
import { useNavigate } from 'react-router'
import { Portrait } from '@/components/birds/Portrait'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { regularPlace, REGULARS_PAGE } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { RegularSheet } from './RegularSheet'

const GROUNDS = ['bg-sky', 'bg-sand', 'bg-blush']

function Met({ regular, ground, onOpen }: { regular: Regular, ground: string, onOpen: () => void }) {
  return (
    <button type="button" className="flex w-full flex-col items-center gap-1 text-center" onClick={onOpen}>
      <Portrait id={regular.id} className={`aspect-[106/86] w-full rounded-[0.875rem] ${ground}`} />
      <span className="text-base font-bold leading-tight">{regular.shortName}</span>
      <span className="text-sm leading-tight">{regular.tagline}</span>
    </button>
  )
}

function NotMet() {
  return (
    <div className="flex w-full flex-col items-center gap-1 text-center">
      <span className="flex aspect-[106/86] w-full items-center justify-center rounded-[0.875rem] border-[3px] border-dashed border-tick font-display text-3xl" aria-hidden="true">?</span>
      <span className="text-base leading-tight">Not met</span>
    </div>
  )
}

/** Who’s been to see you. Tapping one lists everything they’ve asked for. `open` is whose list is showing. */
export function RegularsScreen({ open }: { open?: Regular }) {
  const { regularsMet, lastSeen } = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const closeSheet = useGoBack(REGULARS_PAGE)
  const isMet = (regular: Regular) => regularsMet.includes(regular.id)

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Regulars" onBack={goBack} />
      <ScreenBody>
        <ul className="grid grid-cols-3 gap-x-2.5 gap-y-3.5">
          {REGULARS.map((regular, index) => (
            <li key={regular.id}>
              {isMet(regular)
                ? <Met regular={regular} ground={GROUNDS[index % GROUNDS.length]!} onOpen={() => void navigate(regularPlace(regular.id))} />
                : <NotMet />}
            </li>
          ))}
        </ul>
      </ScreenBody>
      <RegularSheet regular={open && isMet(open) ? open : undefined} lastSeen={lastSeen} onClose={closeSheet} />
    </Screen>
  )
}
