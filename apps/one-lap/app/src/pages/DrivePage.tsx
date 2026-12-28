import type { Race } from '@/lib/race/use-race'
import { isLevelOpen, levelById } from '@ld/one-lap-core'
import { useRef } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Waiting } from '@/components/Waiting'
import { DriveScreen } from '@/features/drive/DriveScreen'
import { refusalOf } from '@/lib/race/refusal'
import { useLevels } from '@/lib/race/use-levels'
import { useRace } from '@/lib/race/use-race'

/** `/drive/2026-12-24`: today's track, or one from a season. `/drive/village-3`: a level. */
export function DrivePage() {
  const { track = '' } = useParams()
  // A new track is a new screen: its car, its ghosts and its laps are all its own.
  return <OneTrack key={track} id={track} />
}

function OneTrack({ id }: { id: string }) {
  const navigate = useNavigate()
  const level = levelById(id)
  const { race, problem, now, today, askAgain } = useRace(id)
  const { list, starsOn, problem: listProblem, askAgain: askForList } = useLevels(level !== null)
  // Once a track has come it stays until you leave it, even if midnight closes it halfway round.
  const kept = useRef<Race | null>(null)
  // A level waits for the list too, which says whether it is open.
  if (!level || (list && isLevelOpen(level, starsOn)))
    kept.current = race ?? kept.current
  if (kept.current)
    return <DriveScreen race={kept.current} now={now} today={today} />
  if (level && list && !isLevelOpen(level, starsOn))
    return <Navigate to="/levels" replace />

  const needsSeason = refusalOf(problem) === 'season-needed'
  return (
    <Waiting
      title={needsSeason ? 'Past tracks' : 'Drive'}
      onBack={() => void navigate(level ? '/levels' : '/')}
      problem={problem ?? (list ? null : listProblem)}
      onRetry={() => {
        askAgain()
        if (level && !list)
          askForList()
      }}
    >
      {needsSeason ? <button type="button" className="btn btn-primary btn-go" onClick={() => void navigate('/season', { replace: true })}>See the season</button> : null}
    </Waiting>
  )
}
