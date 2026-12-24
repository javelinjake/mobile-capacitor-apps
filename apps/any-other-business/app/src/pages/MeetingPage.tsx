import { byLawsInForce, CONFIG } from '@ld/any-other-business-core'
import { Navigate } from 'react-router'
import { DismissedScreen } from '@/features/dismissed/DismissedScreen'
import { EchoScreen } from '@/features/echo/EchoScreen'
import { MeetingScreen } from '@/features/meeting/MeetingScreen'
import { useVoting } from '@/features/meeting/use-voting'
import { MinutesScreen } from '@/features/minutes/MinutesScreen'
import { TITLE } from '@/lib/places'
import { useSave } from '@/lib/save/game'

/**
 * Whatever the term has got to: a motion, the minutes, The Echo or the end. They share one address, so Back never
 * undoes a vote. The meeting stays up until the last vote has finished playing out.
 */
export function MeetingPage() {
  const save = useSave()
  const { term } = save
  const { voted, cast } = useVoting(term)

  if (!term)
    return <Navigate to={TITLE} replace />
  if (voted || (term.showing === 'motion' && !term.ending))
    return <MeetingScreen term={term} voted={voted} onVote={cast} />
  if (term.ending)
    return <DismissedScreen term={term} />
  if (term.showing === 'echo')
    return <EchoScreen term={term} />
  const isFirstMeeting = term.count <= CONFIG.motionsAMonth
  return <MinutesScreen term={term} byLaws={isFirstMeeting ? byLawsInForce(save) : []} />
}
