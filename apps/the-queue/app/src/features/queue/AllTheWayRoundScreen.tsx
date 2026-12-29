import { ENDING, LAST_LINES, LAST_PLACE, placeAt, TALK, writeSummary } from '@ld/the-queue-core'
import { useNavigate } from 'react-router'
import { SettingsIcon } from '@/components/icons'
import { RoundButton, Screen } from '@/components/Screen'
import { World } from '@/components/World'
import { game, useGame, useQueue } from '@/lib/game/game'
import { SETTINGS } from '@/lib/places'
import { useWait } from '@/lib/use-wait'
import { NumbersCard } from './NumbersCard'

/** The last five lines, one at a time. */
function LastLines() {
  const said = useGame(view => view.save.said.length)
  useWait(said === 0 ? TALK.first : ENDING.betweenLines, () => game.sayNextLast(), said)
  const line = LAST_LINES[said - 1]
  return line === undefined ? null : <p key={line} className="say rounded-field bg-white px-4 py-3 text-center text-[1.0625rem] font-bold leading-[1.3] text-balance">{line}</p>
}

/** The counters have stopped. The sound stops a moment later. Then nothing happens. */
function Nothing() {
  useWait(ENDING.soundStopsAfter + ENDING.nothing, () => game.goOn('quiet', 'next'))
  return null
}

/** All the way round. There's nothing left to press: the queue has met its own front. */
export function AllTheWayRoundScreen() {
  const navigate = useNavigate()
  const isQuiet = useGame(view => view.save.step === 'quiet')
  const summary = useQueue(writeSummary)
  return (
    <Screen>
      <header className="z-10 flex shrink-0 items-center gap-3 px-3.5" style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}>
        <NumbersCard />
        <RoundButton label="Settings" onPress={() => void navigate(SETTINGS)}><SettingsIcon /></RoundButton>
      </header>
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-3.5">
        {/* As tall as two lines whether anyone's speaking or not, so the world stays where it is. */}
        <div className="flex min-h-18 max-w-[17rem] shrink-0 items-end" aria-live="polite">{isQuiet ? <Nothing /> : <LastLines />}</div>
        <svg viewBox="-126 -126 252 252" className="arrive block max-h-[22rem] min-h-0 w-full" role="img" aria-label={summary}><World /></svg>
      </main>
      <h1 className="shrink-0 px-5 pb-[max(1.5rem,7dvh)] pt-4 text-center text-xl font-black leading-[1.1]">{placeAt(LAST_PLACE).name}</h1>
    </Screen>
  )
}
