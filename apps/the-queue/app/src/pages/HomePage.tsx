import { QueueScreen } from '@/features/queue/QueueScreen'
import { StartScreen } from '@/features/start/StartScreen'
import { useGame } from '@/lib/game/game'

/** Whatever they were in the middle of. */
export function HomePage() {
  const step = useGame(view => view.save.step)
  return step === 'start' ? <StartScreen /> : <QueueScreen />
}
