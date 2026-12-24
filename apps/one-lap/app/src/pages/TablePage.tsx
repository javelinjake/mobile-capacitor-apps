import { Navigate } from 'react-router'
import { WithToday } from '@/components/WithToday'
import { TableScreen } from '@/features/table/TableScreen'

export function TablePage() {
  return <WithToday title="Today">{({ today, now, onBack }) => (today.track ? <TableScreen today={today} now={now} onBack={onBack} /> : <Navigate to="/" replace />)}</WithToday>
}
