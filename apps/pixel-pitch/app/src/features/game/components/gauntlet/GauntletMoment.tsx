import type { AnyTaps, GauntletMoment as Moment } from '@ld/pixel-pitch-core'
import { useEffect, useState } from 'react'
import { CHANCE_NAME, chanceHow } from '../../lib/chances'
import { useGameConfig } from '../../queries/use-game'
import { cabinetGame } from '../cabinet-games'
import { FreeKickGame } from '../FreeKickGame'
import { PlayTuning } from '../PlayTuning'

function FreeKickChance({ seed, onFinish }: { seed: string, onFinish: (taps: AnyTaps) => void }) {
  return <FreeKickGame seed={seed} onFinish={onFinish as (taps: number[]) => void} chance />
}

/**
 * A Gauntlet match's one moment: a chance for us at its minute, with the usual few seconds to decide. Take it and its
 * game is played at the rung's pace (Clinical makes it easier); the taps go to the server with the finish, which
 * replays them. Let it play, or no answer in time, and the chance is gone: nothing is lost.
 */
export function GauntletMoment({ moment, clubName, onDone }: { moment: Moment, clubName: string, onDone: (taps: AnyTaps | null) => void }) {
  const config = useGameConfig()
  const [taking, setTaking] = useState(false)
  const [left, setLeft] = useState(config.moments.decideSeconds)

  useEffect(() => {
    if (taking)
      return
    if (left <= 0) {
      onDone(null)
      return
    }
    const timer = setTimeout(() => setLeft(seconds => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [taking, left, onDone])

  if (taking) {
    const Game = moment.kind === 'freekick' ? FreeKickChance : cabinetGame(moment.cabinet)
    return (
      <PlayTuning ticket={{ kind: 'chance', tier: 1, cabinet: moment.cabinet, boost: moment.boost, difficulty: moment.difficulty }}>
        <Game seed={moment.seed} onFinish={onDone} />
      </PlayTuning>
    )
  }

  const setup = moment.kind === 'penalty'
    ? `${moment.minute}'. Penalty to ${clubName}!`
    : moment.kind === 'freekick'
      ? `${moment.minute}'. Free kick to ${clubName}, on the edge of the box.`
      : `${moment.minute}'. You pick it up in midfield with only their back line to beat.`
  return (
    <section className="flex flex-col gap-3 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Gauntlet moment">
      <span className="font-display text-sm text-accent">{`Your moment: ${CHANCE_NAME[moment.kind]}`}</span>
      <span className="text-lg">{setup}</span>
      <span>{`Score and it is a goal for ${clubName}. Miss, or let it go, and nothing is lost.`}</span>
      <span className="text-sm text-muted">{chanceHow(moment.kind, config.moments)}</span>
      <div className="flex gap-2.5">
        <button type="button" className="btn btn-ghost min-h-12 flex-1" onClick={() => onDone(null)}>Let it play</button>
        <button type="button" className="btn btn-accent min-h-12 flex-1 font-display text-xs" onClick={() => setTaking(true)}>
          {`Take it · ${Math.max(0, left)}s`}
        </button>
      </div>
    </section>
  )
}
