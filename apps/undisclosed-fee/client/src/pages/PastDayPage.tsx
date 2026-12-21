import { isDayKey } from '@ld/utils/date/local-time'
import { Navigate, useParams } from 'react-router'
import { SummaryScreen } from '../features/quiz/components/SummaryScreen'

/** The result of a closed day: played late (`late`, from `/past/:day`) or really played (`/summary/:day`). */
export function PastDayPage({ late = false }: { late?: boolean }) {
  const { day } = useParams()
  return isDayKey(day) ? <SummaryScreen key={day} day={day} late={late} /> : <Navigate to="/past" replace />
}

export function PastLatePage() {
  return <PastDayPage late />
}
