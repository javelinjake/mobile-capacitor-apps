import { useParams } from 'react-router'
import { SharedLapScreen } from '@/features/share/SharedLapScreen'
import { useGoBack } from '@/hooks/use-go-back'

/** `/lap/…`: what the link under somebody's lap opens. */
export function SharedLapPage() {
  const { token = '' } = useParams()
  return <SharedLapScreen key={token} token={token} onBack={useGoBack()} />
}
