import type { Day, Evening } from '@ld/half-time-core'
import type { Boast } from '@/lib/share/boast'
import { dayAfter, isOpen, recordOf, reportOn, shouldOffer } from '@ld/half-time-core'
import { useMemo } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ShareButton } from '@/components/share/ShareButton'
import { ReportScreen } from '@/features/report/ReportScreen'
import { findAnyDay, isDaily } from '@/lib/days'
import { lastEveningOf } from '@/lib/last-evening'
import { dayPlace, HOME, playPlace, TODAY, unlockPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { shopMode } from '@/lib/services/shop'
import { boastOf } from '@/lib/share/boast'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'

const MAIN = 'btn btn-secondary btn-main w-full'

/** What comes after one of the twelve: the next day, the purchase if that is the moment for it, or home. */
function AfterADay({ day, boast }: { day: Day, boast: Boast }) {
  const navigate = useNavigate()
  const save = useSave()
  const next = dayAfter(day.id)
  const isOffered = shouldOffer(save, day.id) && shopMode() !== 'none'
  const canGoOn = next && (isOpen(save, next) || isOffered)

  function goOn() {
    if (isOffered)
      void navigate(unlockPlace('cup-final'))
    else
      void navigate(canGoOn ? dayPlace(next.id) : HOME, { replace: true })
  }

  return (
    <>
      <button type="button" className={MAIN} onClick={goOn}>{canGoOn ? 'Next day' : 'All twelve days'}</button>
      <div className="flex gap-2.5">
        <button type="button" className="btn btn-neutral flex-1" onClick={() => void navigate(playPlace(day.id), { replace: true, state: { isKickedOff: true } })}>Again</button>
        <ShareButton boast={boast} className="btn-neutral flex-1">Share</ShareButton>
      </div>
    </>
  )
}

/** Today's grid goes on to its card. One caught up on later is shared from here. */
function AfterADaily({ day, boast }: { day: Day, boast: Boast }) {
  const navigate = useNavigate()
  const goBack = useGoBack()
  const isTodays = day.id === useToday()
  if (isTodays)
    return <button type="button" className={MAIN} onClick={() => void navigate(TODAY, { replace: true })}>See your card</button>
  return (
    <>
      <button type="button" className={MAIN} onClick={goBack}>Done</button>
      <ShareButton boast={boast} className="btn-neutral w-full">Share</ShareButton>
    </>
  )
}

function Finished({ day, evening }: { day: Day, evening: Evening }) {
  const goBack = useGoBack()
  const save = useSave()
  const report = useMemo(() => reportOn(day, evening), [day, evening])
  const boast = useMemo(() => boastOf(day, evening, report), [day, evening, report])
  return (
    <ReportScreen
      day={day}
      evening={evening}
      report={report}
      leastCarbon={isDaily(day.id) ? undefined : recordOf(save, day.id).leastCarbon}
      actions={isDaily(day.id) ? <AfterADaily day={day} boast={boast} /> : <AfterADay day={day} boast={boast} />}
      onBack={goBack}
    />
  )
}

export function ReportPage() {
  const { id = '' } = useParams()
  const day = findAnyDay(id)
  const evening = lastEveningOf(id)
  return day && evening ? <Finished day={day} evening={evening} /> : <Navigate to={dayPlace(id)} replace />
}
