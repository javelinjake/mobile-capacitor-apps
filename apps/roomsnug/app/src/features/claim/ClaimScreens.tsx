import type { ClaimView, RoomView } from '@ld/roomsnug-core'
import type { GalleryItem } from '@/components/drawing/GalleryVote'
import type { MessageOf } from '@/hooks/use-room'
import { DrawingPad } from '@ld/game'
import { pens, penWidths } from '@ld/roomsnug-content/themes'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { useEffect } from 'react'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { GalleryVote } from '@/components/drawing/GalleryVote'
import { PenPicker } from '@/components/drawing/PenPicker'
import { ReportButton } from '@/components/drawing/ReportButton'
import { useOwnStrokes } from '@/components/drawing/use-own-strokes'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, listNames, nameOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { ClaimDrawing } from './ClaimDrawing'
import { EvidencePicture } from './EvidencePicture'

const config = DEFAULT_CONFIG
const GRID = config.claim.drawing.grid

const claimOf = (room: RoomView, playerId: string) => `${nameOf(room, playerId, 'Your')}${playerId === room.you ? '' : '\'s'} claim`

/** The aftermath, big, for a few seconds. Every pad opens together after it. */
export function ClaimEvidence({ room, game }: { room: RoomView, game: ClaimView }) {
  const remaining = useRemaining(game.deadlineAt, 100)
  return (
    <>
      <span className="rs-label">{`Claim ${game.round + 1} of ${game.rounds}: the evidence`}</span>
      <div className="ld-box ld-box-shadow bg-base-100 p-2">
        {game.evidence ? <EvidencePicture id={game.evidence.id} /> : null}
      </div>
      <h1 className="ld-display text-[32px] leading-[1.05]">{game.evidence?.title}</h1>
      <BoxPanel className="flex items-center justify-between gap-3 px-4 py-3" role="status">
        <span className="text-base font-bold">What caused it? Get your pen ready.</span>
        <span className="ld-display ld-tabular text-[28px]" aria-hidden="true">{Math.max(1, Math.ceil(remaining / 1000))}</span>
      </BoxPanel>
      {isHost(room) ? <ScreenActions><BoxButton size="sm" onClick={() => sendToRoom({ t: 'host.next' })}>Start drawing now</BoxButton></ScreenActions> : null}
    </>
  )
}

/**
 * Draw what caused it. Done sends the drawing; at the deadline whatever is there is sent, so nobody loses their claim
 * by being slow. Give it a `key` of the round, so each claim starts clean.
 */
export function ClaimDraw({ room, game }: { room: RoomView, game: ClaimView }) {
  const remaining = useRemaining(game.deadlineAt)
  const own = useOwnStrokes(config.claim.drawing)
  const arrived = room.you !== null && game.submitted.includes(room.you)
  const handIn = useRoomSend<MessageOf<'claim.submit'>>(game.round, () => arrived)
  const playing = room.you !== null && game.players.includes(room.you)
  const timeUp = remaining <= 0
  const handedIn = handIn.waiting !== null || arrived
  const done = !playing || handedIn || timeUp
  useCountdownHaptics(remaining, !done)

  const send = () => handIn.send({ t: 'claim.submit', round: game.round, strokes: own.packed() })

  // Time is up: send what is there. The server allows a moment for it to arrive.
  useEffect(() => {
    if (timeUp && playing && !handedIn)
      send()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fires once, when the timer reaches zero
  }, [timeUp])

  return (
    <>
      <BoxPanel className="flex items-center gap-3 px-2.5 py-2">
        <div className="w-20 shrink-0 border-2 border-base-content bg-base-100">{game.evidence ? <EvidencePicture id={game.evidence.id} /> : null}</div>
        <span className="flex min-w-0 flex-col">
          <span className="rs-label">What caused it?</span>
          <span className="break-words text-base font-bold leading-tight">{game.evidence?.title}</span>
        </span>
      </BoxPanel>
      <div className="ld-box ld-box-shadow relative">
        <DrawingPad
          strokes={own.drawn}
          color={pens[own.pen].color}
          penWidth={penWidths[own.size].size}
          width={GRID.width}
          height={GRID.height}
          disabled={done}
          label={`Draw what caused it: ${game.evidence?.title ?? ''}`}
          onChange={own.add}
        />
      </div>
      {done
        ? (
            <ScreenActions>
              <TimerStrip totalMs={timed(config.claim.drawMs, room.extraTime, config)} remainingMs={remaining} />
              <ProgressFooter room={room} players={game.players} done={room.you && handedIn ? [...new Set([...game.submitted, room.you])] : game.submitted} verb="handed in. Waiting for the others" />
            </ScreenActions>
          )
        : (
            <>
              <PenPicker pen={own.pen} size={own.size} canUndo={own.mine.length > 0} onPen={own.setPen} onSize={own.setSize} onUndo={own.undo} />
              <ScreenActions>
                <TimerStrip totalMs={timed(config.claim.drawMs, room.extraTime, config)} remainingMs={remaining} />
                <BoxButton tone="ink" size="lg" onClick={send}>Submit my claim</BoxButton>
              </ScreenActions>
            </>
          )}
    </>
  )
}

/** Each claim full width for a few seconds, with whose it is. The host can skip one. */
export function ClaimGallery({ room, game }: { room: RoomView, game: ClaimView }) {
  const remaining = useRemaining(game.deadlineAt)
  const drawing = game.drawings[game.galleryIndex]
  if (!drawing)
    return null
  const last = game.galleryIndex + 1 >= game.drawings.length
  return (
    <>
      <BoxPanel className="flex items-center gap-3 px-2.5 py-2">
        <div className="w-16 shrink-0 border-2 border-base-content bg-base-100">{game.evidence ? <EvidencePicture id={game.evidence.id} /> : null}</div>
        <span className="flex min-w-0 flex-col">
          <span className="rs-label">{`Claim ${game.galleryIndex + 1} of ${game.drawings.length}`}</span>
          <span className="break-words text-lg font-bold leading-tight">{claimOf(room, drawing.playerId)}</span>
        </span>
      </BoxPanel>
      <div className="ld-box ld-box-shadow relative bg-base-100">
        <ClaimDrawing drawing={drawing} label={`${claimOf(room, drawing.playerId)}: what caused ${game.evidence?.title ?? 'it'}`} />
        {drawing.hidden ? null : <ReportButton drawing={{ id: drawing.id, ownerId: drawing.playerId }} />}
      </div>
      <p className="text-sm font-semibold">{`"It wasn't my fault." Explain yourself, ${nameOf(room, drawing.playerId)}.`}</p>
      <ScreenActions>
        <span className="rs-label">{last ? 'The vote' : 'Next claim'}</span>
        <TimerStrip totalMs={timed(config.claim.galleryMs, room.extraTime, config)} remainingMs={remaining} label="seconds to the next one" />
        {isHost(room) ? <BoxButton size="sm" onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Skip to the vote' : 'Skip this claim'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}

export function ClaimVote({ room, game }: { room: RoomView, game: ClaimView }) {
  const items: GalleryItem[] = game.drawings.map(drawing => ({
    id: drawing.id,
    ownerId: drawing.playerId,
    title: claimOf(room, drawing.playerId),
    picture: <ClaimDrawing drawing={drawing} label={claimOf(room, drawing.playerId)} />,
    hidden: drawing.hidden,
    byline: `What caused ${game.evidence?.title.toLowerCase() ?? 'it'}, according to ${nameOf(room, drawing.playerId)}.`,
  }))
  return (
    <GalleryVote
      room={room}
      players={game.players}
      award={game.awards[game.awardIndex] ?? ''}
      awardLabel={`Claim ${game.round + 1}, award ${game.awardIndex + 1} of ${game.awards.length}`}
      items={items}
      yourVote={game.yourVote}
      done={game.done}
      voteMs={timed(config.claim.voteMs, room.extraTime, config)}
      deadlineAt={game.deadlineAt}
      ownWord="Yours"
      voteFor={drawingId => ({ t: 'claim.vote', round: game.round, awardIndex: game.awardIndex, drawingId })}
      doneMessage={{ t: 'claim.done', round: game.round, awardIndex: game.awardIndex }}
    />
  )
}

/** The claim settled: each award with the drawing that won it, and the points. */
export function ClaimRoundup({ room, game }: { room: RoomView, game: ClaimView }) {
  const remaining = useRemaining(game.deadlineAt)
  const roundup = game.roundup
  if (!roundup)
    return null
  const last = game.round + 1 >= game.rounds
  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-1 px-4 py-3">
        <span className="rs-label">{`Claim ${game.round + 1} of ${game.rounds}: ${game.evidence?.title ?? ''}`}</span>
        <h1 className="ld-display text-[32px] leading-none">The assessor's verdict</h1>
      </BoxPanel>
      <ul className="flex flex-col gap-2" aria-label="Awards">
        {game.awards.map((award, index) => {
          const winners = roundup.winners[index] ?? []
          return (
            <li key={award} className="ld-box flex flex-col gap-1.5 px-2.5 py-2">
              <Tag tone="accent" className="self-start normal-case">{award}</Tag>
              {winners.length === 0 ? <span className="text-sm font-semibold">No votes</span> : null}
              {winners.map((id) => {
                const drawing = game.drawings.find(item => item.playerId === id)
                return (
                  <div key={id} className="flex items-center gap-2.5">
                    <div className="w-20 shrink-0 border-2 border-base-content bg-base-100">{drawing ? <ClaimDrawing drawing={drawing} label={claimOf(room, id)} /> : null}</div>
                    <span className="text-[15px] font-bold">{`${claimOf(room, id)} +${config.claim.awardPoints}`}</span>
                  </div>
                )
              })}
            </li>
          )
        })}
      </ul>
      {(() => {
        const votes = game.players.filter(id => (roundup.votes[id] ?? 0) > 0).sort((a, b) => (roundup.votes[b] ?? 0) - (roundup.votes[a] ?? 0))
        return votes.length > 0
          ? <p className="text-sm font-semibold">{`Votes: ${listNames(votes.map(id => `${nameOf(room, id, 'you')} ${roundup.votes[id]}`))}. A point each.`}</p>
          : null
      })()}
      <ScoresSoFar room={room} ranking={game.ranking} />
      <ScreenActions>
        <span className="rs-label">{last ? 'Final scores' : 'Next claim'}</span>
        <TimerStrip totalMs={timed(config.claim.roundupMs, room.extraTime, config)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next claim'} />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores now' : 'Next claim now'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}
