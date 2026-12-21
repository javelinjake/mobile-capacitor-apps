import type { RoomView } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'
import type { MessageOf } from '@/hooks/use-room'
import { BottomSheet } from '@ld/mobile-ui'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { useState } from 'react'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { Heading, ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { useRemaining, useRoomSend } from '@/hooks/use-room'
import { useReportDrawing } from './use-report-drawing'

export interface GalleryItem {
  id: string
  /** Whose it is: they cannot vote for it, and a report names them. */
  ownerId: string
  title: string
  picture: ReactNode
  hidden: boolean
  /** "Drawn by Sam and Priya." */
  byline: string
}

type VoteMessage = MessageOf<'doodle.vote' | 'claim.vote'>
type DoneMessage = MessageOf<'doodle.done' | 'claim.done'>

const votedFor = (message: VoteMessage) => message.t === 'doodle.vote' ? message.chainId : message.drawingId

/**
 * One award at a time over a gallery of drawings. Tap a drawing to see it large and vote for it; change your mind as
 * often as you like until you tap Done. You cannot vote for your own. Used by every drawing game.
 */
export function GalleryVote({ room, players, award, awardLabel, items, yourVote, done, voteMs, deadlineAt, ownWord, voteFor, doneMessage }: {
  room: RoomView
  players: string[]
  award: string
  /** "Award 1 of 3". Also keys the taps on this phone, so a vote never carries into the next award. */
  awardLabel: string
  items: GalleryItem[]
  yourVote: string | null
  done: string[]
  voteMs: number
  deadlineAt: number
  /** How your own drawing is marked: "You started it", "Yours". */
  ownWord: string
  /** The message that votes for a drawing in this award. */
  voteFor: (id: string) => VoteMessage
  /** The message that says this player has finished with this award. */
  doneMessage: DoneMessage
}) {
  const remaining = useRemaining(deadlineAt)
  const report = useReportDrawing()
  const [looking, setLooking] = useState<string | null>(null)
  const [reporting, setReporting] = useState(false)
  const you = room.you
  const finished = you !== null && done.includes(you)
  // Shown at once on a tap, before the server confirms, and kept through a dropped line. Keyed to the award.
  const voting = useRoomSend<VoteMessage>(awardLabel, message => yourVote === votedFor(message))
  const finishing = useRoomSend<DoneMessage>(awardLabel, () => finished)
  const vote = voting.waiting ? votedFor(voting.waiting) : yourVote
  const playing = you !== null && players.includes(you)
  const isDone = finishing.waiting !== null || finished
  const closing = remaining > 0 && remaining <= 10_000
  useCountdownHaptics(remaining, playing && !isDone)
  const looked = items.find(item => item.id === looking) ?? null

  return (
    <>
      <BoxPanel className="flex flex-col gap-1 px-3.5 py-3">
        <Heading label={awardLabel}>{award}</Heading>
        <p className="text-[13px]">{`Tap a drawing to look at it and vote. You can change your vote until you tap Done. You can't pick your own.`}</p>
      </BoxPanel>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Drawings">
        {items.map((item) => {
          const own = item.ownerId === you
          const yours = vote === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-haspopup="dialog"
              aria-label={`${item.title}${yours ? ', your vote' : own ? `, ${ownWord.toLowerCase()}` : ''}. Look closer`}
              className={`ld-box ld-box-press ld-box-focus flex min-h-[132px] flex-col gap-1 p-1.5 text-left ${own ? 'ld-box-dashed' : ''} ${yours ? 'shadow-[4px_4px_0_var(--color-base-content)]' : ''}`}
              onClick={() => setLooking(item.id)}
            >
              <div className="bg-base-100">{item.picture}</div>
              <span className="break-words text-xs font-bold leading-tight">{item.title}</span>
              {yours ? <Tag tone="accent" className="self-start border-0 text-[10px]">Your vote</Tag> : own ? <Tag className="self-start text-[10px]">{ownWord}</Tag> : null}
            </button>
          )
        })}
      </div>

      {closing
        ? <p role="timer" aria-label={`${Math.ceil(remaining / 1000)} seconds left`} className="ld-display ld-tabular text-center text-[64px] leading-none">{Math.ceil(remaining / 1000)}</p>
        : <TimerStrip totalMs={voteMs} remainingMs={remaining} label="seconds left to vote" />}
      <button type="button" className="rs-link self-start" onClick={() => setReporting(true)}>Report a drawing</button>
      <ScreenActions>
        <ProgressFooter room={room} players={players} done={done} verb="are done" />
        {playing
          ? (
              <BoxButton
                tone="ink"
                size="lg"
                busy={isDone}
                busyLabel="Done. Waiting for the others"
                onClick={() => finishing.send(doneMessage)}
              >
                {vote ? 'Done' : 'Done without voting'}
              </BoxButton>
            )
          : null}
      </ScreenActions>

      <BottomSheet open={Boolean(looked)} title={looked?.title ?? ''} onClose={() => setLooking(null)}>
        {looked
          ? (
              <div className="flex flex-col gap-3 pb-1">
                <div className="ld-box bg-base-100">{looked.picture}</div>
                <p className="text-sm font-semibold">{looked.byline}</p>
                {looked.ownerId === you
                  ? <p className="text-sm font-bold">This one's yours, so you can't vote for it.</p>
                  : (
                      <BoxButton
                        tone={vote === looked.id ? 'plain' : 'accent'}
                        size="lg"
                        disabled={!playing || isDone}
                        onClick={() => {
                          voting.send(voteFor(looked.id))
                          setLooking(null)
                        }}
                      >
                        {vote === looked.id ? 'Your vote. Tap to keep it' : 'Vote for this one'}
                      </BoxButton>
                    )}
              </div>
            )
          : null}
      </BottomSheet>

      <BottomSheet open={reporting} title="Report a drawing" onClose={() => setReporting(false)}>
        <div className="flex flex-col gap-2.5 pb-1">
          {items.filter(item => !item.hidden).map(item => (
            <BoxButton
              key={item.id}
              onClick={() => {
                report(item)
                setReporting(false)
              }}
            >
              {item.title}
            </BoxButton>
          ))}
        </div>
      </BottomSheet>
    </>
  )
}
