import { Navigate } from 'react-router'
import { MissedScreen } from '@/features/today/MissedScreen'
import { TodayScreen } from '@/features/today/TodayScreen'
import { dayPlace, HOME } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { boastFromSave } from '@/lib/share/boast'
import { useGoBack } from '@/lib/use-go-back'
import { useToday } from '@/lib/use-today'

export function TodayPage() {
  const save = useSave()
  const today = useToday()
  const goBack = useGoBack()
  const boast = boastFromSave(save, today)
  return boast ? <TodayScreen save={save} today={today} boast={boast} onBack={goBack} /> : <Navigate to={dayPlace(today)} replace />
}

export function MissedPage() {
  const save = useSave()
  const today = useToday()
  const goBack = useGoBack()
  return save.unlocked ? <MissedScreen save={save} today={today} onBack={goBack} /> : <Navigate to={HOME} replace />
}
