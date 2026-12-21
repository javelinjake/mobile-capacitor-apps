import { isDayKey } from '@ld/utils/date/local-time'
import { Navigate, useParams } from 'react-router'
import { PlayScreen } from '../features/quiz/components/PlayScreen'

/** A closed day played late, for nothing. */
export function PastPlayPage() {
  const { day } = useParams()
  return isDayKey(day) ? <PlayScreen key={day} pastDay={day} /> : <Navigate to="/past" replace />
}
