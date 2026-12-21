import type { MinuteView, RoomView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { DEFAULT_CONFIG, snapValue, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, NumberLine, Slider, Tag, TimerStrip } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { Heading, ScreenActions } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { isHost, listNames, nameOf, useRemaining, useRoomSend } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { formatValue, shortValue } from './format'

const config = DEFAULT_CONFIG
/** A moved slider is sent once it has been still this long, so a drag is one message, not fifty. */
const SEND_AFTER_MS = 300

function QuestionPanel({ game, stage }: { game: MinuteView, stage?: string }) {
  return (
    <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
      <span className="flex w-full items-center justify-between gap-2">
        <span className="rs-label">{`Question ${game.index + 1} of ${game.total}`}</span>
        {stage ? <Tag tone="accent" tilt className="px-2 text-[13px]">{stage}</Tag> : null}
      </span>
      <Heading size="md">{game.question?.text}</Heading>
    </BoxPanel>
  )
}

/**
 * Your answer on the slider, then your guess at where the room's middle answer will land. The slider sends as it
 * settles, so an answer counts even if Done is never tapped; Done locks it in.
 */
export function MinuteSlide({ room, game }: { room: RoomView, game: MinuteView }) {
  const question = game.question
  const stage = game.phase === 'guess' ? 'guess' : 'answer'
  const remaining = useRemaining(game.deadlineAt)
  const you = room.you
  const playing = you !== null && game.players.includes(you)
  const sent = stage === 'answer' ? game.yourAnswer : game.yourGuess
  const middleOfScale = question ? snapValue(question, (question.min + question.max) / 2) : 0
  const [value, setValue] = useState(() => sent ?? (stage === 'guess' ? game.yourAnswer : null) ?? middleOfScale)
  const lockedIn = you !== null && game.done.includes(you)
  const lockIn = useRoomSend<MessageOf<'minute.set'>>(`${game.index}:${stage}`, () => lockedIn)
  const done = lockIn.waiting !== null || lockedIn
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useCountdownHaptics(remaining, playing && !done)
  useEffect(() => () => {
    if (timer.current)
      clearTimeout(timer.current)
  }, [])
  if (!question)
    return null

  const move = (next: number) => {
    setValue(next)
    if (timer.current)
      clearTimeout(timer.current)
    timer.current = setTimeout(() => sendToRoom({ t: 'minute.set', index: game.index, stage, value: next, done: false }), SEND_AFTER_MS)
  }
  const lock = () => {
    if (timer.current)
      clearTimeout(timer.current)
    lockIn.send({ t: 'minute.set', index: game.index, stage, value, done: true })
  }
  const format = (next: number) => formatValue(question, next)
  const totalMs = timed(stage === 'answer' ? config.minute.answerMs : config.minute.guessMs, room.extraTime, config)

  return (
    <>
      <QuestionPanel game={game} stage={stage === 'answer' ? 'Your answer' : 'Guess the middle'} />
      <TimerStrip totalMs={totalMs} remainingMs={remaining} />
      {playing
        ? (
            <BoxPanel className="flex flex-col gap-3 px-3 py-3.5">
              {stage === 'guess'
                ? <p className="text-sm font-semibold">{`Now guess the room's middle answer: half said more, half said less.${game.yourAnswer === null ? '' : ` You said ${format(game.yourAnswer)}.`}`}</p>
                : <p className="text-sm font-semibold">What do you think? Nobody sees it until the end.</p>}
              <Slider label={stage === 'answer' ? 'Your answer' : 'The middle answer'} value={value} min={question.min} max={question.max} step={question.step} format={format} disabled={done} onChange={move} />
            </BoxPanel>
          )
        : <BoxPanel role="status" className="px-4 py-3.5 text-[15px] font-bold">You're watching this game. Everyone is answering on their phones.</BoxPanel>}
      <ScreenActions>
        {playing
          ? done
            ? <BoxPanel role="status" className="px-3 py-3 text-center text-[15px] font-bold">{`Locked in: ${format(value)}`}</BoxPanel>
            : <BoxButton tone="ink" size="lg" onClick={lock}>{stage === 'answer' ? 'Lock in my answer' : 'Lock in my guess'}</BoxButton>
          : null}
        <ProgressFooter room={room} players={game.players} done={done && you ? [...new Set([...game.done, you])] : game.done} verb="locked in" />
      </ScreenActions>
    </>
  )
}

/** Everyone's answers on one line with the middle marked, then whose guess was closest. The host moves on. */
export function MinuteReveal({ room, game }: { room: RoomView, game: MinuteView }) {
  const remaining = useRemaining(game.deadlineAt)
  const { question, reveal } = game
  if (!question || !reveal)
    return null
  const format = (value: number) => formatValue(question, value)
  const you = room.you
  const guesses = Object.entries(reveal.guesses)
    .map(([playerId, guess]) => ({ playerId, guess, miss: reveal.middle === null ? 0 : Math.abs(guess - reveal.middle), points: reveal.gained[playerId] ?? 0 }))
    .sort((a, b) => a.miss - b.miss)
  const last = game.index + 1 >= game.total
  const noAnswer = game.players.filter(id => reveal.answers[id] === undefined)

  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-1.5 px-4 py-3.5">
        <span className="rs-label">{`Question ${game.index + 1} of ${game.total}`}</span>
        <p className="text-[15px] font-bold leading-snug">{question.text}</p>
        <span className="rs-label mt-1">The middle answer</span>
        <h1 className="ld-display ld-pop text-[40px] leading-none">{reveal.middle === null ? 'Nobody answered' : format(reveal.middle)}</h1>
      </BoxPanel>
      <NumberLine
        label="Everyone's answers"
        min={question.min}
        max={question.max}
        format={value => shortValue(question, value)}
        marks={Object.entries(reveal.answers).map(([playerId, value]) => ({ key: playerId, value, label: nameOf(room, playerId, 'You'), detail: format(value), tone: playerId === you ? 'accent' : 'plain' }))}
        guides={reveal.middle === null ? [] : [{ key: 'middle', value: reveal.middle, label: `Middle: ${format(reveal.middle)}` }]}
      />
      {noAnswer.length > 0 ? <p className="ld-box border-dashed px-2.5 py-2 text-[13px] font-semibold">{`No answer: ${listNames(noAnswer.map(id => nameOf(room, id, 'You')))}.`}</p> : null}
      <section className="flex flex-col gap-1.5">
        <h2 className="rs-label">Closest guesses</h2>
        {guesses.length === 0
          ? <p className="ld-box border-dashed px-2.5 py-2 text-[13px] font-semibold">Nobody guessed.</p>
          : (
              <ol className="flex flex-col gap-1">
                {guesses.map(row => (
                  <li key={row.playerId} className={`ld-box flex min-h-10 items-center gap-2 px-2.5 ${row.points > 0 ? 'bg-tile-1' : ''}`}>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{nameOf(room, row.playerId, 'You')}</span>
                    <span className="ld-tabular text-[13px] font-semibold">{`guessed ${format(row.guess)}`}</span>
                    <span className="ld-display ld-tabular w-10 text-right text-base">{row.points > 0 ? `+${row.points}` : '0'}</span>
                  </li>
                ))}
              </ol>
            )}
      </section>
      <ScreenActions>
        {isHost(room)
          ? <BoxButton tone="ink" size="lg" onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores' : 'Next question'}</BoxButton>
          : <BoxPanel role="status" className="px-3 py-3 text-center text-[15px] font-bold">{`Argue it out. ${nameOf(room, room.hostId, 'You')} moves on when you're done`}</BoxPanel>}
        <span className="text-center text-xs font-semibold">{`Moves on by itself in ${Math.ceil(remaining / 1000)}s`}</span>
      </ScreenActions>
    </>
  )
}
