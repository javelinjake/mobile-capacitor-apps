import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { useGoBack } from '@/hooks/use-go-back'
import { useToday } from '@/lib/race/use-race'

/** Everything but the name is on this phone, so it opens with no signal. */
export function SettingsPage() {
  return <SettingsScreen name={useToday().today?.me.name ?? null} onBack={useGoBack()} />
}
