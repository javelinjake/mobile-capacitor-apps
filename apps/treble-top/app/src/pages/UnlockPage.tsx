import { useGoBack } from '@ld/app-kit/router'
import { useNavigate, useSearchParams } from 'react-router'
import { UnlockScreen } from '@/features/unlock/UnlockScreen'
import { OFFERED_FROM, RUN } from '@/lib/places'
import { startRun } from '@/lib/save/play'

export function UnlockPage() {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const from = OFFERED_FROM.find(place => place === search.get('from')) ?? 'settings'

  return (
    <UnlockScreen
      from={from}
      // The run waiting at the door carries on, with the mats it had.
      onOpen={from === 'door' ? () => void navigate(RUN, { replace: true }) : goBack}
      onPlayTheAnchor={() => {
        startRun()
        void navigate(RUN, { replace: true })
      }}
      onBack={goBack}
    />
  )
}
