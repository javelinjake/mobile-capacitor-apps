import type { NormalView, RoomView } from '@ld/roomsnug-core'
import type { BallotWords, ClaimRow } from '@/components/boxlid/ClaimBallot'
import type { MessageOf } from '@/hooks/use-room'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, TimerStrip } from '@ld/ui'
import { useState } from 'react'
import { ClaimBallot, ClaimSummary } from '@/components/boxlid/ClaimBallot'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'

const config = DEFAULT_CONFIG

const WORDS: BallotWords = { lead: 'Says they managed to:', yes: 'Counts', no: 'Nope', accepted: 'Counts!', rejected: 'Nope' }

function ProblemCard({ game }: { game: NormalView }) {
  return (
    <BoxPanel shadow className="flex flex-col items-start gap-1 px-4 py-3">
      <span className="rs-label">{`Problem ${game.round + 1} of ${game.rounds}`}</span>
      <h1 className="ld-display text-[28px] leading-[1.1]">{game.problem?.text}</h1>
    </BoxPanel>
  )
}

/**
 * The room talks the problem over, and everyone slips in their secret mission. Tap "I did it" when you have; you can
 * take it back. The mission can be hidden from wandering eyes.
 */
export function NormalDiscuss({ room, game }: { room: RoomView, game: NormalView }) {
  const remaining = useRemaining(game.deadlineAt)
  const [hidden, setHidden] = useState(false)
  // Shown at once on a tap, before the server confirms, and kept through a dropped line. Keyed to the round.
  const claiming = useRoomSend<MessageOf<'normal.claim'>>(game.round, message => game.youClaimed === message.done)
  const claimed = claiming.waiting?.done ?? game.youClaimed
  useCountdownHaptics(remaining, game.yourMission !== null)

  const claim = (done: boolean) => {
    claiming.send({ t: 'normal.claim', round: game.round, done })
  }

  return (
    <>
      <ProblemCard game={game} />
      <TimerStrip totalMs={timed(config.normal.discussMs, room.extraTime, config)} remainingMs={remaining} label="seconds of talking left" />
      {game.yourMission
        ? (
            <>
              <BoxPanel className="flex flex-col items-start gap-1.5 bg-tile-2 px-4 py-3">
                <span className="rs-label">Your secret mission</span>
                <p className={`text-xl font-bold leading-tight ${hidden ? 'select-none blur-md' : ''}`} aria-hidden={hidden || undefined}>{game.yourMission.text}</p>
                <button type="button" className="ld-box-focus text-[13px] font-bold underline" onClick={() => setHidden(!hidden)}>
                  {hidden ? 'Show my mission' : 'Hide it'}
                </button>
              </BoxPanel>
              <p className="text-sm font-semibold">Talk the problem over like normal people. Slip your mission in without getting caught.</p>
              {/* The label says the state, so no aria-pressed: a screen reader would say it twice. */}
              <BoxButton size="lg" tone={claimed ? 'plain' : 'ink'} onClick={() => claim(!claimed)}>
                {claimed ? 'Done it. (Tap to take it back)' : 'I did it'}
              </BoxButton>
            </>
          )
        : <p className="text-sm font-semibold">You're watching this one. Listen out for anything odd.</p>}
      {isHost(room) ? <ScreenActions><BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>Stop talking, start judging</BoxButton></ScreenActions> : null}
    </>
  )
}

export function NormalJudge({ room, game }: { room: RoomView, game: NormalView }) {
  if (!game.judging)
    return null
  return (
    <>
      <span className="rs-label">{`Problem ${game.round + 1}: ${game.problem?.text ?? ''}`}</span>
      <ClaimBallot room={room} judging={game.judging} round={game.round} players={game.players} words={WORDS} voteMs={timed(config.normal.voteMs, room.extraTime, config)} />
    </>
  )
}

function summaryRows(game: NormalView): ClaimRow[] {
  const summary = game.summary
  if (!summary)
    return []
  return game.players.map((id) => {
    const verdict = summary.verdicts[id]
    return {
      playerId: id,
      text: summary.missions[id]?.text ?? '',
      outcome: verdict ? (verdict.accepted ? 'accepted' : 'rejected') : 'unclaimed',
      gained: summary.gained[id] ?? 0,
    }
  })
}

/** Every mission, claimed or not, with what the room said. */
export function NormalSummary({ room, game }: { room: RoomView, game: NormalView }) {
  const remaining = useRemaining(game.deadlineAt)
  const last = game.round + 1 >= game.rounds
  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-1 px-4 py-3">
        <span className="rs-label">{`Problem ${game.round + 1} of ${game.rounds}`}</span>
        <h1 className="ld-display text-[32px] leading-none">Everyone's missions</h1>
      </BoxPanel>
      <ClaimSummary room={room} rows={summaryRows(game)} label="Everyone's missions" />
      <ScoresSoFar room={room} ranking={game.ranking} />
      <ScreenActions>
        <span className="rs-label">{last ? 'Final scores' : 'Next problem'}</span>
        <TimerStrip totalMs={timed(config.normal.summaryMs, room.extraTime, config)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next problem'} />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores now' : 'Next problem now'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}
