import type { Race } from '@/lib/race/use-race'
import { useRef } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Waiting } from '@/components/Waiting'
import { DriveScreen } from '@/features/drive/DriveScreen'
import { refusalOf } from '@/lib/race/refusal'
import { useRace } from '@/lib/race/use-race'

/** `/drive/2026-12-24`: today's track, or one from a season. */
export function DrivePage() {
  const { day = '' } = useParams()
  // A new track is a new screen: its car, its ghosts and its laps are all its own.
  return <OneDay key={day} day={day} />
}

function OneDay({ day }: { day: string }) {
  const navigate = useNavigate()
  const { race, problem, now, today, askAgain } = useRace(day)
  // Once a track has come it stays until you leave it, even if midnight closes it halfway round.
  const kept = useRef<Race | null>(null)
  kept.current = race ?? kept.current
  if (kept.current)
    return <DriveScreen race={kept.current} now={now} today={today} />

  const needsSeason = refusalOf(problem) === 'season-needed'
  return (
    <Waiting title={needsSeason ? 'Past tracks' : 'Drive'} onBack={() => void navigate('/')} problem={problem} onRetry={askAgain}>
      {needsSeason ? <button type="button" className="btn btn-primary btn-go" onClick={() => void navigate('/season', { replace: true })}>See the season</button> : null}
    </Waiting>
  )
}
