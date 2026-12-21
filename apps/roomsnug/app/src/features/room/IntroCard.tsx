import type { GameView, RoomView } from '@ld/roomsnug-core'
import { BoxPanel, Tag } from '@ld/ui'
import { Heading } from '@/components/boxlid/Screen'
import { GAME_INFO } from '@/config/games'
import { useCountdownHaptics } from '@/hooks/use-countdown-haptics'
import { useRemaining } from '@/hooks/use-room'

/** The few seconds before a game: what it is and how to play. */
export function IntroCard({ game }: { room: RoomView, game: GameView }) {
  const remaining = useRemaining(game.deadlineAt, 100)
  useCountdownHaptics(remaining, true, 5)
  const seconds = Math.max(1, Math.ceil(remaining / 1000))
  const how = GAME_INFO[game.kind]
  return (
    <>
      <BoxPanel shadow className="flex flex-col items-start gap-3 px-4 py-4">
        <Tag tone="accent" tilt className="px-2 text-[13px]">Get ready</Tag>
        <Heading label="How to play" size="xl">{how.title}</Heading>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-[17px] font-semibold">
          {how.how.map(step => <li key={step}>{step}</li>)}
        </ol>
      </BoxPanel>
      <div className="mt-auto flex flex-col items-center gap-1" role="timer" aria-label={`Starting in ${seconds}`}>
        <span className="rs-label">Starting in</span>
        <span key={seconds} className="ld-display ld-tabular ld-flip text-[120px] leading-none" aria-hidden="true">{seconds}</span>
      </div>
    </>
  )
}
