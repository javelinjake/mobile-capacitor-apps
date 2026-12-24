import { Navigate, useSearchParams } from 'react-router'
import { NoAdsScreen } from '@/features/unlock/NoAdsScreen'
import { HOME, OFFERED_FROM } from '@/lib/places'
import { shopMode } from '@/lib/services/shop'

export function NoAdsPage() {
  const [search] = useSearchParams()
  const from = OFFERED_FROM.find(place => place === search.get('from')) ?? 'settings'
  // Nothing for sale here, such as on the web, so there is nothing to show.
  return shopMode() === 'none' ? <Navigate to={HOME} replace /> : <NoAdsScreen from={from} />
}
