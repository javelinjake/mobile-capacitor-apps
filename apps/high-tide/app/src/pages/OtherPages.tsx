import type { OfferedFrom } from '@/lib/places'
import { useSearchParams } from 'react-router'
import { MoreScreen } from '@/features/more/MoreScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { OFFERED_FROM } from '@/lib/places'

const isKnown = (from: string | null): from is OfferedFrom => OFFERED_FROM.includes(from as OfferedFrom)

export function MorePage() {
  const [params] = useSearchParams()
  const from = params.get('from')
  return <MoreScreen from={isKnown(from) ? from : 'link'} />
}

export const SettingsPage = () => <SettingsScreen />
