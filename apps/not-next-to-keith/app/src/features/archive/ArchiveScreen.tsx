import { VENUE_IDS, VENUES } from '@ld/not-next-to-keith-core'
import { useNavigate } from 'react-router'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { noAdsPlace, venuePlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { useOffer } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'
import { Calendar } from './Calendar'
import { howManyListed, solvedAt, weddingsAt } from './openings'
import { VenuePicture } from './VenuePicture'

/** Every daily so far, and the extra weddings in three sizes. */
export function ArchiveScreen() {
  const save = useSave()
  const goBack = useGoBack()
  const navigate = useNavigate()
  const { today } = useToday()
  const offer = useOffer()

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Archive" onBack={goBack} />
      <ScreenBody className="gap-5">
        <Calendar save={save} today={today} />
        <section>
          <h2 className="mb-2.5 text-[1.1875rem] font-extrabold">{`${howManyListed(save)} more weddings`}</h2>
          <ul className="flex flex-col gap-2.5">
            {VENUE_IDS.map(venue => (
              <li key={venue}>
                <button
                  type="button"
                  data-press
                  className="flex min-h-[4.875rem] w-full items-center gap-3.5 rounded-[1.25rem] bg-evening px-3.5 py-2 text-left"
                  onClick={() => void navigate(venuePlace(venue))}
                >
                  <VenuePicture seats={VENUES[venue].seats} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[1.1875rem] font-extrabold leading-tight">{VENUES[venue].name}</span>
                    <span className="block text-[0.9375rem] text-mint">{`${VENUES[venue].seats} seats`}</span>
                  </span>
                  <span className="text-[1.0625rem] font-bold">{`${solvedAt(venue, save)} of ${weddingsAt(venue, save).length}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {offer && !save.noAds
          ? <button type="button" className="btn btn-secondary btn-main" onClick={() => void navigate(noAdsPlace('archive'))}>{`Open them all, ${offer.price}`}</button>
          : null}
      </ScreenBody>
    </Screen>
  )
}
