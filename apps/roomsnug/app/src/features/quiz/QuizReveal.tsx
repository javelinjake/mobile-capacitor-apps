import type { QuizView, RoomView } from '@ld/roomsnug-core'
import { DEFAULT_CONFIG, timed } from '@ld/roomsnug-core'
import { BoxButton, BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { TickIcon } from '@/components/boxlid/Icons'
import { ScoresSoFar } from '@/components/boxlid/ScoreTable'
import { ScreenActions } from '@/components/boxlid/Screen'
import { isHost, listNames, nameOf, useRemaining } from '@/hooks/use-room'
import { sendToRoom } from '@/lib/room/client'
import { LETTERS } from './letters'

/** The answer, who picked what, who did not answer and why, and the top three so far. */
export function QuizReveal({ room, game }: { room: RoomView, game: QuizView }) {
  const remaining = useRemaining(game.deadlineAt)
  const { question, reveal } = game
  if (!question || !reveal)
    return null
  const you = room.you
  const playing = you !== null && game.players.includes(you)
  const right = you !== null && reveal.picks[you] === reveal.answer
  const gained = you ? reveal.gained[you] ?? 0 : 0
  const missed = reveal.noAnswer.find(item => item.playerId === you)
  const yourLine = !playing
    ? 'You\'re watching this game.'
    : right
      ? `You got it in ${((reveal.yourElapsedMs ?? 0) / 1000).toFixed(1)} seconds`
      : missed
        ? 'You ran out of time'
        : `You picked ${question.options[reveal.picks[you]] ?? 'something else'}`
  const last = game.index + 1 >= game.total

  return (
    <>
      <BoxPanel shadow className="flex flex-col gap-2.5 px-4 py-3.5">
        <div className="flex items-center gap-3">
          {right ? <span className="flex h-12 w-12 shrink-0 items-center justify-center border-[3px] border-base-content bg-tile-1"><TickIcon /></span> : null}
          <div className="flex min-w-0 flex-col">
            <span className="rs-label">{right ? 'Correct answer' : 'The answer was'}</span>
            <h1 className="ld-display ld-flip break-words text-[34px] leading-[1.15]">{question.options[reveal.answer]}</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5" role="status">
          <p className="text-sm font-semibold">{yourLine}</p>
          {playing ? <Tag tone="accent" tilt={3} className="ml-auto px-2 text-[13px] normal-case">{right ? `+${gained} points` : '0 points'}</Tag> : null}
        </div>
      </BoxPanel>

      <ul className="flex flex-col gap-1.5" aria-label="Who picked what">
        {question.options.map((option, index) => {
          const pickers = game.players.filter(id => reveal.picks[id] === index).map(id => nameOf(room, id))
          const correct = index === reveal.answer
          return (
            <li key={option} className={`flex min-h-11 items-center gap-2.5 border-[3px] border-base-content px-2.5 py-1 ${correct ? 'bg-tile-1' : 'bg-base-100'}`}>
              <span className="ld-box ld-display flex h-7 w-7 shrink-0 items-center justify-center text-sm">{LETTERS[index]}</span>
              <span className="min-w-0 break-words text-base font-bold">{option}</span>
              {correct ? <Tag>Correct</Tag> : null}
              <span className="ml-auto text-right text-[13px] font-semibold">{pickers.length > 0 ? listNames(pickers) : 'Nobody'}</span>
            </li>
          )
        })}
      </ul>

      {reveal.noAnswer.length > 0
        ? (
            <p className="ld-box border-dashed px-2.5 py-2 text-[13px] font-semibold">
              {`No answer: ${reveal.noAnswer.map(item => `${nameOf(room, item.playerId, 'You')} ${item.reason === 'away' ? (item.playerId === you ? 'were away' : 'is away') : 'ran out of time'}`).join('. ')}.`}
            </p>
          )
        : null}

      <ScoresSoFar room={room} ranking={game.ranking} label="Top three" max={DEFAULT_CONFIG.quiz.topCount} row />

      {game.manual
        ? (
            <ScreenActions>
              {isHost(room)
                ? <BoxButton tone="ink" size="lg" onClick={() => sendToRoom({ t: 'host.next' })}>{last ? 'Final scores' : 'Next question'}</BoxButton>
                : <BoxPanel role="status" className="px-3 py-3 text-center text-[15px] font-bold">{`Waiting for ${nameOf(room, room.hostId, 'you')} to go on`}</BoxPanel>}
            </ScreenActions>
          )
        : (
            <ScreenActions>
              <span className="rs-label">{last ? 'Final scores' : 'Next question'}</span>
              <TimerStrip totalMs={timed(DEFAULT_CONFIG.quiz.revealMs, room.extraTime, DEFAULT_CONFIG)} remainingMs={remaining} label={last ? 'seconds to the final scores' : 'seconds to the next question'} />
            </ScreenActions>
          )}
    </>
  )
}
