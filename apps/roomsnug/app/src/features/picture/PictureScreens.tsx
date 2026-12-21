import type { PictureView, RoomView } from '@ld/roomsnug-core'
import type { BallotWords, ClaimRow } from '@/components/boxlid/ClaimBallot'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { ClaimBallot, ClaimSummary } from '@/components/boxlid/ClaimBallot'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, nameOf, useRemaining } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'

const config = DEFAULT_CONFIG

const WORDS: BallotWords = { lead: 'Their brief was:', yes: 'Pulled it off', no: 'Not quite', accepted: 'Pulled it off!', rejected: 'Not quite' }

function SceneCard({ game, small = false }: { game: PictureView, small?: boolean }) {
  return (
    <BoxPanel shadow className={`flex flex-col items-start gap-1 ${small ? 'px-3 py-2' : 'px-4 py-3.5'}`}>
      <span className="rs-label">{`Photo ${game.round + 1} of ${game.rounds}`}</span>
      <h1 className={`ld-display leading-[1.05] ${small ? 'text-[24px]' : 'text-[34px]'}`}>{game.scene?.text}</h1>
    </BoxPanel>
  )
}

/** Who has the camera, in a line. */
function cameraLine(room: RoomView, game: PictureView): string {
  if (!game.photographer)
    return 'Prop a phone up on a self-timer, or ask someone very patient.'
  return game.photographer === room.you ? 'You\'re taking this one. Get your camera out.' : `${nameOf(room, game.photographer)} is taking this one.`
}

function BriefCard({ game }: { game: PictureView }) {
  if (!game.yourBrief)
    return null
  return (
    <BoxPanel className="flex flex-col items-start gap-1 bg-tile-2 px-4 py-3">
      <span className="rs-label">Your secret brief</span>
      <p className="text-xl font-bold leading-tight">{game.yourBrief.text}</p>
    </BoxPanel>
  )
}

/** The scene for everyone, and a secret brief for everyone in front of the camera. */
export function PictureLook({ room, game }: { room: RoomView, game: PictureView }) {
  const remaining = useRemaining(game.deadlineAt)
  const shooting = game.photographer !== null && game.photographer === room.you
  return (
    <>
      <SceneCard game={game} />
      <p className="text-sm font-semibold">{cameraLine(room, game)}</p>
      {shooting
        ? <p className="ld-box px-3 py-2 text-sm font-semibold">No brief for you. Everyone else has one. You'll get a point for each one they pull off in your photo.</p>
        : <BriefCard game={game} />}
      <TimerStrip totalMs={timed(config.picture.lookMs, room.extraTime, config)} remainingMs={remaining} label="seconds until you pose" />
      {isHost(room) ? <ScreenActions><BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>Start posing now</BoxButton></ScreenActions> : null}
    </>
  )
}

/** Get into place. The phone buzzes harder as the photo nears. */
export function PicturePose({ room, game }: { room: RoomView, game: PictureView }) {
  const remaining = useRemaining(game.deadlineAt)
  useCountdownHaptics(remaining)
  const shooting = game.photographer !== null && game.photographer === room.you
  return (
    <>
      <h1 className="ld-display ld-pop text-[40px] leading-none">Get in the picture!</h1>
      <SceneCard game={game} small />
      {shooting
        ? <p className="ld-box px-3 py-2 text-sm font-semibold">Line them up. Take the photo when the phones say Hold it.</p>
        : (
            <>
              <BriefCard game={game} />
              <p className="text-sm font-semibold">{cameraLine(room, game)}</p>
            </>
          )}
      <TimerStrip totalMs={timed(config.picture.poseMs, room.extraTime, config)} remainingMs={remaining} label="seconds until the photo" />
    </>
  )
}

/** Every phone says the same thing at once, so nobody moves. */
export function PictureHold({ room, game }: { room: RoomView, game: PictureView }) {
  const shooting = game.photographer !== null && game.photographer === room.you
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
      <span className="ld-display ld-pop text-[64px] leading-none">{shooting ? 'Take it now!' : 'Hold it!'}</span>
      <span className="text-base font-semibold">{game.scene?.text}</span>
    </div>
  )
}

export function PictureJudge({ room, game }: { room: RoomView, game: PictureView }) {
  if (!game.judging)
    return null
  const shower = game.photographer
    ? game.photographer === room.you ? 'Show everyone your photo.' : `${nameOf(room, game.photographer)}, pass the photo round.`
    : 'Pass the photo round.'
  return (
    <>
      <span className="rs-label">{`Photo ${game.round + 1}: ${game.scene?.text ?? ''}`}</span>
      <ClaimBallot room={room} judging={game.judging} round={game.round} players={game.players} words={WORDS} voteMs={timed(config.picture.voteMs, room.extraTime, config)}>
        {game.judging.index === 0 && game.judging.stage === 'vote' ? <Tag tone="accent" className="self-start normal-case">{shower}</Tag> : null}
      </ClaimBallot>
    </>
  )
}

function summaryRows(game: PictureView): ClaimRow[] {
  const summary = game.summary
  if (!summary)
    return []
  return game.players.map((id) => {
    const verdict = summary.verdicts[id]
    return {
      playerId: id,
      text: summary.briefs[id]?.text ?? '',
      outcome: id === summary.photographer ? 'camera' : verdict?.accepted ? 'accepted' : 'rejected',
      gained: summary.gained[id] ?? 0,
    }
  })
}

/** Every brief, with what the room said. */
export function PictureSummary({ room, game }: { room: RoomView, game: PictureView }) {
  const remaining = useRemaining(game.deadlineAt)
  const last = game.round + 1 >= game.rounds
  return (
    <>
      <SceneCard game={game} small />
      <ClaimSummary room={room} rows={summaryRows(game)} label="Everyone's briefs" />
      <ScoresSoFar room={room} ranking={game.ranking} />
      <ScreenActions>
        <span className="rs-label">{last ? 'Final scores' : 'Next photo'}</span>
        <TimerStrip totalMs={timed(config.picture.summaryMs, room.extraTime, config)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next photo'} />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores now' : 'Next photo now'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}
