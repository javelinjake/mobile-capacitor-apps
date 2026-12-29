import { useGoBack } from '@ld/app-kit/router'
import { JOBS } from '@ld/flea-market-core'
import { Navigate, useNavigate } from 'react-router'
import { DoorsScreen } from '@/features/doors/DoorsScreen'
import { HOME, STALL } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { startTomorrow } from '@/lib/save/play'

/** The day the doors open. Nothing to see until they have. */
export function DoorsPage() {
  const { jobsDone } = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()
  if (jobsDone < JOBS.length)
    return <Navigate to={HOME} replace />

  function serve() {
    startTomorrow()
    void navigate(STALL, { replace: true })
  }

  return <DoorsScreen onServe={serve} onBack={goBack} />
}
