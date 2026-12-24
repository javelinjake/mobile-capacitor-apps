import { PrivacyScreen } from '@/features/settings/PrivacyScreen'
import { useGoBack } from '@/hooks/use-go-back'

export function PrivacyPage() {
  return <PrivacyScreen onBack={useGoBack('/settings')} />
}
