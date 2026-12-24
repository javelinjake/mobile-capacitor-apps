import { WithToday } from '@/components/WithToday'
import { ShareScreen } from '@/features/share/ShareScreen'

export function SharePage() {
  return <WithToday title="Send it">{({ today, now, onBack }) => <ShareScreen today={today} now={now} onBack={onBack} />}</WithToday>
}
