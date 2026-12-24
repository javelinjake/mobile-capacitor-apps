import type { Day } from '@ld/half-time-core'
import { Navigate, useNavigate, useParams } from 'react-router'
import { BriefingScreen } from '@/features/briefing/BriefingScreen'
import { playPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'
import { wayInto } from '@/lib/way-in'

function Briefing({ day, isUnderWay }: { day: Day, isUnderWay: boolean }) {
  const navigate = useNavigate()
  const goBack = useGoBack()
  return (
    <BriefingScreen
      day={day}
      action={isUnderWay ? 'Carry on' : 'Kick off'}
      onStart={() => void navigate(playPlace(day.id), { replace: true, state: { isKickedOff: true } })}
      onBack={goBack}
    />
  )
}

export function DayPage() {
  const { id = '' } = useParams()
  const save = useSave()
  const wayIn = wayInto(id, save, useToday())
  return 'day' in wayIn ? <Briefing day={wayIn.day} isUnderWay={save.underWay?.date === id} /> : <Navigate to={wayIn.goTo} replace />
}
