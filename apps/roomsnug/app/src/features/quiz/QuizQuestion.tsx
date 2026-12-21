import type { QuizView, RoomView } from '@ld/roomsnug-core'
import type { MessageOf } from '@/hooks/use-room'
import { BoxPanel, Tag, TimerStrip } from '@ld/ui'
import { ProgressFooter } from '@/components/boxlid/PlayerBits'
import { Heading } from '@/components/boxlid/Screen'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { serverNow, useRoomSend, useServerNow } from '@/hooks/use-room'
import { LETTERS } from './letters'

/**
 * One question. The four answers are all the same neutral white, marked A to D, so no colour says "right" before the
 * reveal. A tap locks the answer in: that tile gets the shadow and the words, and the others stop. The right answer is
 * not in this phone's state until the server reveals it.
 */
export function QuizQuestion({ room, game, title }: { room: RoomView, game: QuizView, title: string }) {
  const now = useServerNow()
  // Shown at once on a tap, before the server confirms, and kept through a dropped line. Keyed to the question.
  const answer = useRoomSend<MessageOf<'quiz.answer'>>(game.index, () => game.yourChoice !== null)
  const question = game.question
  const choice = game.yourChoice ?? answer.waiting?.choice ?? null
  const open = now >= game.revealAt && now < game.deadlineAt
  useCountdownHaptics(Math.max(0, game.deadlineAt - now), open && choice === null)
  if (!question)
    return null

  return (
    <>
      <TimerStrip totalMs={game.deadlineAt - game.revealAt} remainingMs={game.deadlineAt - now} />
      <BoxPanel shadow className="flex flex-col gap-1.5 px-4 py-3.5">
        <Heading label={title}>{question.text}</Heading>
      </BoxPanel>
      <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Answers">
        {question.options.map((option, index) => {
          const yours = choice === index
          const off = choice !== null || !open
          return (
            <button
              key={option}
              type="button"
              aria-pressed={yours}
              aria-disabled={off || undefined}
              className={`ld-box-press ld-box-focus flex min-h-[108px] flex-col gap-2 border-[3px] border-base-content bg-base-100 p-2.5 text-left ${yours ? 'ld-box-shadow bg-base-200' : ''}`}
              onClick={() => {
                if (off)
                  return
                answer.send({ t: 'quiz.answer', index: game.index, choice: index, elapsedMs: Math.max(0, Math.round(serverNow() - game.revealAt)) })
              }}
            >
              <span className="ld-box ld-display flex h-8 w-8 items-center justify-center text-[17px]" aria-hidden="true">{LETTERS[index]}</span>
              <span className="break-words text-[19px] font-bold leading-tight">
                <span className="sr-only">{`${LETTERS[index]}: `}</span>
                {option}
              </span>
              {yours ? <Tag className="self-start">Locked in</Tag> : null}
            </button>
          )
        })}
      </div>
      <ProgressFooter room={room} players={game.players} done={choice !== null && room.you ? [...new Set([...game.answered, room.you])] : game.answered} verb="answered" className="mt-auto" />
    </>
  )
}
