import { useGoBack } from '@ld/app-kit/router'
import { FoundScreen } from '@/features/found/FoundScreen'

export function FoundPage() {
  return <FoundScreen onBack={useGoBack()} />
}
