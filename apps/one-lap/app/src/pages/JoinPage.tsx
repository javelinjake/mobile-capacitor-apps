import { useParams } from 'react-router'
import { WithToday } from '@/components/WithToday'
import { JoinScreen } from '@/features/crews/JoinScreen'

/** `/join/paddock-K7MQ2P`: what the link to a group opens. */
export function JoinPage() {
  const { code = '' } = useParams()
  return <WithToday title="Join a group">{({ today, onBack }) => <JoinScreen key={code} code={code} table={today} onBack={onBack} />}</WithToday>
}
