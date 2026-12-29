import { ENDING } from '@ld/the-queue-core'
import { Screen } from '@/components/Screen'
import { game } from '@/lib/game/game'
import { useWait } from '@/lib/use-wait'

/** Inside. Nothing to see for a second and a half. */
export function DarkScreen() {
  useWait(ENDING.dark, () => game.goOn('dark', 'clerk'))
  return <Screen isDark><main className="flex-1" /></Screen>
}
