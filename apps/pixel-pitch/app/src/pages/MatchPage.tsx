import { ScreenContent } from '@ld/mobile-ui'
import { useParams } from 'react-router'
import { MatchView } from '@/features/game/components/screens'

export function MatchPage() {
  const { no } = useParams()
  // Keyed by the match: Next match goes from /match/3 to /match/4 on the same route, and without a new key the
  // report, its live moment and the line-up sheet would carry on from the match before.
  return <ScreenContent><MatchView key={no} /></ScreenContent>
}
