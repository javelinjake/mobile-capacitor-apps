import type { RoomView, WaitView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, NumberLine, Tag, TimerStrip } from '@ld/ui'
import { useEffect, useRef } from 'react'
import { ScreenActions } from '@/components/boxlid/Screen'
import { isHost, listNames, nameOf, serverNow, useRemaining, useRoomSend, useServerNow } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'

const config = DEFAULT_CONFIG

/** "7.5 seconds", "10 seconds". */
const seconds = (ms: number, digits = 1) => `${(ms / 1000).toFixed(ms % 1000 === 0 && digits === 1 ? 0 : digits)} seconds`
const clock = (ms: number) => (Math.max(0, ms) / 1000).toFixed(1)

function DistractionCard({ text, going }: { text: string, going: boolean }) {
  return (
    <BoxPanel shadow className="flex flex-col items-start gap-2 bg-primary px-4 py-4 text-primary-content">
      <Tag tilt className="px-2 text-[13px]">You're the distraction</Tag>
      <p className="ld-display text-[26px] leading-tight">{text}</p>
      <p className="text-sm font-bold">{going ? 'Go! Keep it up until everyone has tapped. Don\'t tap yourself.' : 'Start the moment the clock starts. The worse they do, the more you score.'}</p>
    </BoxPanel>
  )
}

/** The target, who is distracting, and the house rule: everyone else stays silent. */
export function WaitBrief({ room, game }: { room: RoomView, game: WaitView }) {
  const remaining = useRemaining(game.deadlineAt)
  const distracting = game.distractors.length > 0
  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
        <span className="rs-label">{`Round ${game.round + 1} of ${game.rounds}`}</span>
        <span className="text-[15px] font-bold">Tap when you think</span>
        <h1 className="ld-display ld-pop text-[46px] leading-none">{seconds(game.targetMs)}</h1>
        <span className="text-[15px] font-bold">have passed.</span>
      </BoxPanel>
      {game.yourCard
        ? <DistractionCard text={game.yourCard.text} going={false} />
        : (
            <BoxPanel className="flex flex-col gap-1 px-4 py-3">
              <p className="text-[15px] font-bold">{distracting ? `${listNames(game.distractors.map(id => nameOf(room, id, 'You')))} ${game.distractors.length === 1 ? 'is' : 'are'} trying to put you off.` : 'Everyone counts in their head.'}</p>
              <p className="text-sm font-semibold">{`The clock shows for ${seconds(config.wait.clockShowMs, 0)}, then hides. ${distracting ? 'Everyone else: not a sound.' : 'No counting out loud.'}`}</p>
            </BoxPanel>
          )}
      <ScreenActions>
        <span className="rs-label">Clock starts</span>
        <TimerStrip totalMs={timed(config.wait.briefMs, room.extraTime, config)} remainingMs={remaining} label="seconds until the clock starts" />
      </ScreenActions>
    </>
  )
}

/**
 * The count. The clock runs for two seconds and hides; then there is only the button. No timer, no vibration, and
 * nothing about anyone else's tap, so the only clock is the one in your head.
 */
export function WaitCount({ room, game }: { room: RoomView, game: WaitView }) {
  const now = useServerNow(50)
  const tapRoom = useRoomSend<MessageOf<'wait.tap'>>(game.round, () => game.yourTap !== null)
  // A touch fires pointerdown and then click: the ref makes sure that is one tap, whatever has redrawn in between.
  const sent = useRef<number | null>(null)
  const you = room.you
  const playing = you !== null && game.players.includes(you)
  const elapsed = now - game.startAt
  const started = elapsed >= 0
  const showing = started && elapsed < config.wait.clockShowMs
  const done = game.yourTap !== null || tapRoom.waiting !== null
  // A tap the room refused can be made again.
  useEffect(() => {
    if (!done)
      sent.current = null
  }, [done])

  if (game.yourCard)
    return <DistractionCard text={game.yourCard.text} going={started} />

  const tap = () => {
    if (!started || done || !playing || sent.current === game.round)
      return
    sent.current = game.round
    // The tap's time is taken now, not at the next redraw.
    tapRoom.send({ t: 'wait.tap', round: game.round, elapsedMs: Math.max(0, Math.round(serverNow() - game.startAt)) })
  }

  return (
    <>
      <BoxPanel className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="flex flex-col">
          <span className="rs-label">{`Round ${game.round + 1} of ${game.rounds}`}</span>
          <span className="text-[15px] font-bold">{`Target: ${seconds(game.targetMs)}`}</span>
        </span>
        <span className="ld-display ld-tabular text-[40px] leading-none" aria-live="off">
          {!started ? 'Ready' : showing ? clock(elapsed) : '?.?'}
        </span>
      </BoxPanel>
      {playing
        ? (
            <button
              type="button"
              aria-disabled={!started || done || undefined}
              className={`ld-box-press ld-box-focus ld-display flex min-h-[300px] flex-1 flex-col items-center justify-center gap-2 border-[3px] border-base-content text-[56px] leading-none ${done ? 'bg-base-100' : started ? 'ld-box-shadow bg-primary text-primary-content' : 'border-dashed bg-base-100'}`}
              // Pointerdown for the timing; click as well, for switch access and voice control, which send only a click.
              onPointerDown={tap}
              onClick={tap}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ')
                  tap()
              }}
            >
              {done ? 'Tapped' : started ? 'Tap' : 'Wait…'}
              <span className="font-sans text-[15px] font-bold">{done ? 'Now keep quiet until everyone has.' : started ? `When ${seconds(game.targetMs)} have passed` : 'Get ready'}</span>
            </button>
          )
        : <BoxPanel role="status" className="px-4 py-3.5 text-[15px] font-bold">You're watching. Not a sound.</BoxPanel>}
      {game.distractors.length > 0 ? <p className="text-center text-sm font-semibold">{`Ignore ${listNames(game.distractors.map(id => nameOf(room, id)))}.`}</p> : null}
    </>
  )
}

/** Every tap on a timeline with the target marked, and what each tap and each distraction was worth. */
export function WaitReveal({ room, game }: { room: RoomView, game: WaitView }) {
  const remaining = useRemaining(game.deadlineAt)
  const reveal = game.reveal
  if (!reveal)
    return null
  const you = room.you
  const tappers = game.players.filter(id => !reveal.distractors.includes(id))
  const taps = Object.entries(reveal.taps)
  const latest = Math.max(reveal.targetMs * 1.5, ...taps.map(([, at]) => at))
  const yourTap = you ? reveal.taps[you] : undefined
  const missed = yourTap === undefined ? null : yourTap - reveal.targetMs
  const title = you && reveal.distractors.includes(you)
    ? `+${reveal.gained[you] ?? 0} for the chaos`
    : missed === null ? 'No tap' : Math.abs(missed) < 50 ? 'Bang on!' : `${(Math.abs(missed) / 1000).toFixed(1)}s ${missed < 0 ? 'early' : 'late'}`
  const last = game.round + 1 >= game.rounds
  const noTap = tappers.filter(id => reveal.taps[id] === undefined)

  return (
    <>
      <BoxPanel shadow role="status" className="flex flex-col items-start gap-1 px-4 py-3.5">
        <span className="rs-label">{`Round ${game.round + 1}: target ${seconds(reveal.targetMs)}`}</span>
        <h1 className="ld-display ld-pop text-[38px] leading-none">{title}</h1>
        {yourTap !== undefined ? <p className="text-sm font-semibold">{`You tapped at ${(yourTap / 1000).toFixed(2)}s. +${reveal.gained[you!] ?? 0}`}</p> : null}
      </BoxPanel>
      <NumberLine
        label="When everyone tapped"
        min={0}
        max={Math.ceil(latest / 1000) * 1000}
        format={value => `${Math.round(value / 1000)}s`}
        marks={taps.map(([playerId, at]) => ({ key: playerId, value: at, label: nameOf(room, playerId, 'You'), detail: `${(at / 1000).toFixed(2)}s +${reveal.gained[playerId] ?? 0}`, tone: playerId === you ? 'accent' : 'plain' }))}
        guides={[{ key: 'target', value: reveal.targetMs, label: `Target ${(reveal.targetMs / 1000).toFixed(1)}s` }]}
      />
      {noTap.length > 0 ? <p className="ld-box border-dashed px-2.5 py-2 text-[13px] font-semibold">{`No tap: ${listNames(noTap.map(id => nameOf(room, id, 'You')))}.`}</p> : null}
      {reveal.distractors.length > 0
        ? <p className="ld-box px-2.5 py-2 text-[13px] font-semibold">{`Distracting: ${reveal.distractors.map(id => `${nameOf(room, id, 'You')} +${reveal.gained[id] ?? 0}`).join(', ')}.`}</p>
        : null}
      <ScreenActions>
        <span className="rs-label">{last ? 'Final scores' : 'Next round'}</span>
        <TimerStrip totalMs={timed(config.wait.revealMs, room.extraTime, config)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next round'} />
        {isHost(room) ? <BoxButton onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores now' : 'Next round now'}</BoxButton> : null}
      </ScreenActions>
    </>
  )
}
