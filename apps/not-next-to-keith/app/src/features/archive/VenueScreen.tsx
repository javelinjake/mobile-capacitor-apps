import type { Save, Venue } from '@ld/not-next-to-keith-core'
import { isOpen, isSolvedAlready, VENUES } from '@ld/not-next-to-keith-core'
import { useNavigate } from 'react-router'
import { LockIcon, TickIcon } from '@/components/icons'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { today } from '@/lib/clock'
import { noAdsPlace, solvedPlace, weddingPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'
import { weddingsAt } from './openings'

type State = 'done' | 'started' | 'open' | 'locked'

const LOOKS: Record<State, { look: string, says: string }> = {
  done: { look: 'bg-candle text-marquee', says: 'Done' },
  started: { look: 'bg-tablecloth text-marquee', says: 'Started' },
  open: { look: 'bg-tablecloth text-marquee', says: 'Ready' },
  locked: { look: 'bg-evening text-mint', says: 'Locked' },
}

function stateOf(save: Save, id: string): State {
  if (isSolvedAlready(save, id))
    return 'done'
  if (!isOpen(save, id, today()))
    return 'locked'
  return save.tables[id] ? 'started' : 'open'
}

/** All the weddings of one size. The first three are free to try, and locked ones lead to the purchase. */
export function VenueScreen({ venue }: { venue: Venue }) {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const { name, seats } = VENUES[venue]

  function open(id: string, state: State) {
    if (state === 'locked')
      return navigate(noAdsPlace('archive'))
    return navigate(state === 'done' ? solvedPlace(id) : weddingPlace(id))
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title={name} subtitle={`${seats} seats`} onBack={goBack} />
      <ScreenBody>
        <ol className="grid grid-cols-4 gap-2.5">
          {weddingsAt(venue, save).map((id, index) => {
            const state = stateOf(save, id)
            return (
              <li key={id}>
                <button
                  type="button"
                  data-press
                  className={`relative flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-[1.25rem] ${LOOKS[state].look}`}
                  onClick={() => void open(id, state)}
                >
                  <span className="sr-only">Wedding</span>
                  <span className="ld-display text-2xl">{index + 1}</span>
                  <span className="flex h-5 items-center text-sm font-bold">
                    {state === 'done' ? <TickIcon /> : null}
                    {state === 'locked' ? <LockIcon /> : null}
                    <span className={state === 'done' || state === 'locked' ? 'sr-only' : ''}>{LOOKS[state].says}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </ScreenBody>
    </Screen>
  )
}
