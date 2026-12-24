import type { DartsId, Game, Play } from '@ld/treble-top-core'
import { isOver, pickMat, stepUp } from '@ld/treble-top-core'
import { useEffect, useState } from 'react'
import { LandlordScreen } from './LandlordScreen'
import { LockInScreen } from './LockInScreen'
import { MatchScreen } from './MatchScreen'
import { OverScreen } from './OverScreen'
import { PickScreen } from './PickScreen'

/** Long enough to see the last dart go in and read what it scored. */
const LOOK_AT_IT_MS = 900

interface RunScreenProps {
  play: Play
  set: DartsId
  best: number
  onPlay: (game: Game) => void
  /** What the button at the end of the run does. */
  next: { label: string, onPress: () => void }
  onLeave: () => void
  /** From the end of the run. */
  onHome: () => void
}

/**
 * Whether to stay on the board a moment, because the dart that ended the match has only just landed. A run opened after
 * its last dart goes straight to the result.
 */
function useLastLook({ stage }: Game): boolean {
  const [seen, setSeen] = useState(stage)
  useEffect(() => {
    const timer = setTimeout(setSeen, stage === 'throwing' ? 0 : LOOK_AT_IT_MS, stage)
    return () => clearTimeout(timer)
  }, [stage])
  return seen === 'throwing' && stage !== 'throwing'
}

/** A run, from the first dart to the last, one screen for each thing it asks. Tonight’s run is played on it too. */
export function RunScreen({ play: { game, cabinetBefore }, set, best, onPlay, next, onLeave, onHome }: RunScreenProps) {
  const isLooking = useLastLook(game)
  const { stage, run } = game

  if (stage === 'throwing' || isLooking)
    return <MatchScreen key={`${run.seed} ${run.match} ${run.livesUsed}`} game={game} set={set} onPlay={onPlay} onLeave={onLeave} />
  if (stage === 'meeting')
    return <LandlordScreen game={game} onStepUp={() => onPlay(stepUp(game))} onLeave={onLeave} />
  if (stage === 'picking')
    return <PickScreen game={game} set={set} onPick={mat => onPlay(pickMat(game, mat))} onLeave={onLeave} />
  if (isOver(game))
    return <OverScreen game={game} cabinetBefore={cabinetBefore} best={best} next={next} onHome={onHome} />
  return <LockInScreen game={game} set={set} onStepUp={() => onPlay(stepUp(game))} onLeave={onLeave} />
}
