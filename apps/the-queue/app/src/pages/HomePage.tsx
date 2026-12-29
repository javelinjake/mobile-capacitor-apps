import { EndingScreen } from '@/features/ending/EndingScreen'
import { AllTheWayRoundScreen } from '@/features/queue/AllTheWayRoundScreen'
import { QueueScreen } from '@/features/queue/QueueScreen'
import { StartScreen } from '@/features/start/StartScreen'
import { useGame } from '@/lib/game/game'

/** Whatever they were in the middle of. */
export function HomePage() {
  const step = useGame(view => view.save.step)
  switch (step) {
    case 'start': return <StartScreen />
    case 'playing': return <QueueScreen />
    case 'round':
    case 'quiet': return <AllTheWayRoundScreen />
    default: return <EndingScreen step={step} />
  }
}
