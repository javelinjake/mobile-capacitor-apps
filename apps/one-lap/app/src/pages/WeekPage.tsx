import { WithToday } from '@/components/WithToday'
import { WeekScreen } from '@/features/week/WeekScreen'

export function WeekPage() {
  return <WithToday title="This week">{({ today, onBack }) => <WeekScreen table={today} onBack={onBack} />}</WithToday>
}
