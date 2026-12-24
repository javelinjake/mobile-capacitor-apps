import { Link, useParams } from 'react-router'
import { Waiting } from '@/components/Waiting'
import { CornersScreen } from '@/features/corners/CornersScreen'
import { useGoBack } from '@/hooks/use-go-back'
import { refusalOf } from '@/lib/race/refusal'
import { useRace } from '@/lib/race/use-race'

/** `/corners/2026-12-24`: one track, corner by corner. */
export function CornersPage() {
  const { day = '' } = useParams()
  const onBack = useGoBack('/table')
  const { race, problem, askAgain } = useRace(day)
  if (race)
    return <CornersScreen race={race} onBack={onBack} />
  return (
    <Waiting title="Corner by corner" onBack={onBack} problem={problem} onRetry={askAgain}>
      {refusalOf(problem) === 'season-needed' ? <Link to="/season" replace className="btn btn-primary btn-go">See the season</Link> : null}
    </Waiting>
  )
}
