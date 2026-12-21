import type { JudgingView, RoomView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { votersFor } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { ScreenActions } from '@/components/boxlid/Screen'
import { isHost, listNames, nameOf, playerOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { CrossIcon, TickIcon } from './Icons'
import { PlayerName, ProgressFooter } from './PlayerBits'

export interface BallotWords {
  /** Over the card: "Says they managed to" or "Their brief was". */
  lead: string
  yes: string
  no: string
  /** The verdicts, said big: "Counts!", "Nope". */
  accepted: string
  rejected: string
}

/**
 * The room judges one claim: whose it is and what it was, two big buttons for everyone else, and the verdict when the
 * vote closes. Votes are secret until then; only who has voted shows. Used by every game the room referees.
 */
export function ClaimBallot({ room, judging, round, players, words, voteMs, children }: {
  room: RoomView
  judging: JudgingView
  round: number
  players: string[]
  words: BallotWords
  /** The vote's full time, for the timer bar. */
  voteMs: number
  /** Anything the game adds under the card, such as "Olu, show everyone the photo". */
  children?: React.ReactNode
}) {
  const remaining = useRemaining(judging.deadlineAt)
  // Shown at once on a tap, before the server confirms, and kept through a dropped line. Keyed to the claim.
  const key = `${round}:${judging.index}`
  const voting = useRoomSend<MessageOf<'judge.vote'>>(key, message => judging.yourVote === message.yes)
  const you = room.you
  const owner = judging.item.playerId
  const voters = votersFor(players, judging.item)
  const canVote = you !== null && voters.includes(you)
  const vote = voting.waiting?.yes ?? judging.yourVote
  const voted = vote !== null && you ? [...new Set([...judging.voted, you])] : judging.voted
  const verdict = judging.verdict

  const send = (yes: boolean) => voting.send({ t: 'judge.vote', round, index: judging.index, yes })

  return (
    <>
      <span className="rs-label">{`${judging.index + 1} of ${judging.count}`}</span>
      <BoxPanel shadow className="flex flex-col items-start gap-2 px-4 py-3.5">
        <PlayerName room={room} player={playerOf(room, owner)} you={owner === you} size={28} />
        <span className="text-[13px] font-semibold">{words.lead}</span>
        <p className="ld-display text-[26px] leading-[1.1] [overflow-wrap:anywhere]">{judging.item.text}</p>
      </BoxPanel>
      {children}

      {verdict
        ? (
            <BoxPanel shadow role="status" className={`ld-pop flex flex-col items-start gap-1 px-4 py-3 ${verdict.accepted ? 'bg-tile-1' : 'bg-base-100'}`}>
              <span className="flex items-center gap-2">
                {verdict.accepted ? <TickIcon /> : <CrossIcon />}
                <span className="ld-display text-[34px] leading-none">{verdict.accepted ? words.accepted : words.rejected}</span>
              </span>
              <span className="text-sm font-semibold">
                {verdict.yes.length + verdict.no.length === 0
                  ? 'Nobody voted, so it counts.'
                  : [
                      verdict.yes.length > 0 ? `${words.yes}: ${listNames(verdict.yes.map(id => nameOf(room, id)))}.` : '',
                      verdict.no.length > 0 ? `${words.no}: ${listNames(verdict.no.map(id => nameOf(room, id)))}.` : '',
                    ].filter(Boolean).join(' ')}
              </span>
            </BoxPanel>
          )
        : (
            <>
              <TimerStrip totalMs={voteMs} remainingMs={remaining} />
              {canVote
                ? (
                    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Your verdict">
                      {([true, false] as const).map(yes => (
                        <button
                          key={String(yes)}
                          type="button"
                          aria-pressed={vote === yes}
                          className={`ld-box-press ld-box-focus flex min-h-20 flex-col items-center justify-center gap-1 border-[3px] border-base-content px-2 text-lg font-bold ${vote === yes ? 'ld-box-shadow bg-tile-2' : 'bg-base-100'}`}
                          onClick={() => vote !== yes && send(yes)}
                        >
                          {yes ? <TickIcon /> : <CrossIcon />}
                          {yes ? words.yes : words.no}
                        </button>
                      ))}
                    </div>
                  )
                : <Tag className="self-start normal-case">{owner === you ? 'The room is deciding. Plead your case.' : 'You\'re watching this one.'}</Tag>}
              <ProgressFooter room={room} players={voters} done={voted} verb="voted" />
            </>
          )}

      {isHost(room)
        ? (
            <ScreenActions>
              <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>
                {verdict ? (judging.index + 1 < judging.count ? 'Next one now' : 'Round scores now') : 'Close the vote now'}
              </BoxButton>
            </ScreenActions>
          )
        : null}
    </>
  )
}

export type ClaimOutcome = 'accepted' | 'rejected' | 'unclaimed' | 'camera'

export interface ClaimRow {
  playerId: string
  text: string
  outcome: ClaimOutcome
  gained: number
}

const OUTCOME_WORDS: Record<ClaimOutcome, string> = {
  accepted: 'Counted',
  rejected: 'Turned down',
  unclaimed: 'Not claimed',
  camera: 'Took the photo',
}

/** A round once judged: everyone's card, what the room said and the points, so nothing stays secret. */
export function ClaimSummary({ room, rows, label }: { room: RoomView, rows: ClaimRow[], label: string }) {
  return (
    <ul className="flex flex-col gap-1.5" aria-label={label}>
      {rows.map((row, index) => (
        <li
          key={row.playerId}
          className={`ld-pop flex flex-col gap-1 border-[3px] border-base-content px-2.5 py-2 ${row.outcome === 'accepted' ? 'bg-tile-1' : row.outcome === 'unclaimed' ? 'border-dashed bg-base-100' : 'bg-base-100'}`}
          style={{ '--ld-delay': `${index * 90}ms` } as React.CSSProperties}
        >
          <div className="flex items-center gap-2">
            <PlayerName room={room} player={playerOf(room, row.playerId)} you={row.playerId === room.you} size={20} />
            <span className="ml-auto flex shrink-0 items-center gap-1 text-[13px] font-bold">
              {row.outcome === 'accepted' ? <TickIcon size={16} /> : row.outcome === 'rejected' ? <CrossIcon size={16} /> : null}
              {OUTCOME_WORDS[row.outcome]}
              <span className="ld-tabular">{row.gained === 0 ? '' : ` ${row.gained > 0 ? '+' : ''}${row.gained}`}</span>
            </span>
          </div>
          {row.text ? <span className="text-sm font-semibold">{row.text}</span> : null}
        </li>
      ))}
    </ul>
  )
}
