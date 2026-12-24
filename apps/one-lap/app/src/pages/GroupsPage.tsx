import { WithToday } from '@/components/WithToday'
import { GroupsScreen } from '@/features/crews/GroupsScreen'

export function GroupsPage() {
  return <WithToday title="Groups">{({ today, onBack }) => <GroupsScreen table={today} onBack={onBack} />}</WithToday>
}
