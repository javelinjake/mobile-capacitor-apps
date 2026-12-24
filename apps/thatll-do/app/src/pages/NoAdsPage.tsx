import type { OfferedFrom } from '@/lib/places'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { NoAdsScreen } from '@/features/shop/NoAdsScreen'
import { fieldPlace, HOME, OFFERED_FROM } from '@/lib/places'
import { shopMode } from '@/lib/services/shop'
import { useGoBack } from '@/lib/use-go-back'

const isPlace = (value: string | null): value is OfferedFrom => (OFFERED_FROM as readonly (string | null)[]).includes(value)

/** `from` says where it was offered. Between two fields `then` is the next one, which is where every way out goes. */
export function NoAdsPage() {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const from = search.get('from')
  const then = Number(search.get('then'))
  if (shopMode() === 'none')
    return <Navigate to={HOME} replace />
  return <NoAdsScreen from={isPlace(from) ? from : 'settings'} onDone={then > 0 ? () => void navigate(fieldPlace(then), { replace: true }) : goBack} />
}
