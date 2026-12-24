import { Navigate, useSearchParams } from 'react-router'
import { UnlockScreen } from '@/features/unlock/UnlockScreen'
import { HOME, OFFERED_FROM } from '@/lib/places'
import { shopMode } from '@/lib/services/shop'

export function UnlockPage() {
  const [search] = useSearchParams()
  const from = OFFERED_FROM.find(place => place === search.get('from')) ?? 'home'
  // Nothing for sale here, such as on the web, so there is nothing to show.
  return shopMode() === 'none' ? <Navigate to={HOME} replace /> : <UnlockScreen from={from} />
}
