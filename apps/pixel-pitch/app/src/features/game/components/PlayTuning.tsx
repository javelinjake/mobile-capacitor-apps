import type { Cabinet, Ticket } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { isCabinet, playConfig } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { useGameConfig } from '../queries/use-game'
import { PlayConfigContext } from '../queries/use-play-config'
import { StartCountdown } from './StartCountdown'

/**
 * Every game gets a 3-2-1 first, with how to play shown on it, so each one starts the same way. The games that move
 * as soon as they appear need it to be ready for the first touch; the aiming games (free kick, penalties) have it too,
 * and their aim only starts sweeping at GO (their clocks are held through it).
 */
const HOW_TO_PLAY: Record<Cabinet, string> = {
  kick: 'Tap when the aim is over the yellow target. A top corner is 3 points and makes your next kick count double.',
  pens: 'Tap when the ball is in a yellow corner, away from the keeper: 2 points. Anywhere else in the goal, 1.',
  keepy: 'Tap the ball when it drops into the shaded zone. Miss it, or tap too early, and you stumble. A gold ball counts double.',
  keeper: 'Tap the ball before it crosses the line. Tap before it is struck and you have dived too early.',
  dribble: 'Move left and right to get past the defenders.',
}

/**
 * Wraps a play of a game in the tuning its ticket was issued at: quicker in each league, and a single round for a
 * match moment. The server replays the taps with the same tuning (`playConfig`), so what the player sees is what is
 * scored. Every game gets a 3-2-1 countdown first, wherever it is played from.
 */
export function PlayTuning({ ticket, children }: { ticket: Pick<Ticket, 'kind' | 'tier' | 'cabinet' | 'boost' | 'difficulty'>, children: ReactNode }) {
  const config = useGameConfig()
  const tuned = useMemo(() => playConfig(config, ticket), [config, ticket])
  const cabinet = ticket.cabinet ?? (isCabinet(ticket.kind) ? ticket.kind : null)
  const game = <PlayConfigContext value={tuned}>{children}</PlayConfigContext>
  const hint = cabinet ? HOW_TO_PLAY[cabinet] : undefined
  return hint ? <StartCountdown hint={hint}>{game}</StartCountdown> : game
}
