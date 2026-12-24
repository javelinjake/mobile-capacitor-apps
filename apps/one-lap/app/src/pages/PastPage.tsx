import { PastScreen } from '@/features/past/PastScreen'
import { useGoBack } from '@/hooks/use-go-back'

export function PastPage() {
  return <PastScreen onBack={useGoBack()} />
}
