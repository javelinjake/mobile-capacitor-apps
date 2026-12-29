import { useGoBack } from '@ld/app-kit/router'
import { useNavigate, useSearchParams } from 'react-router'
import { UnlockScreen } from '@/features/unlock/UnlockScreen'
import { OFFERED_FROM, STALL } from '@/lib/places'

export function UnlockPage() {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const from = OFFERED_FROM.find(place => place === search.get('from')) ?? 'settings'
  // It came up by itself on the way to the next day, so either way that is where it goes.
  const onwards = from === 'job' ? () => void navigate(STALL, { replace: true }) : goBack

  return <UnlockScreen from={from} onOpen={onwards} onBack={onwards} />
}
