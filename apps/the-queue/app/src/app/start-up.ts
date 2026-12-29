import { hideSplashScreen } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { game } from '@/lib/game/game'
import { allowCounts } from '@/lib/services/counts'

let started: Promise<void> | null = null

async function start() {
  void lockOrientation('portrait')
  await game.boot()
  void allowCounts(game.getView().save.settings.counts)
  void hideSplashScreen()
}

/** Everything the app does once when it opens. The first screen is drawn as soon as the save has been read. */
export function startUp(): Promise<void> {
  started ??= start()
  return started
}
