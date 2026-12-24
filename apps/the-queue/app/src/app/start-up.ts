import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { STATUS_BAR } from '@/config/theme.config'
import { game } from '@/lib/game/game'

let started: Promise<void> | null = null

async function start() {
  void lockOrientation('portrait')
  void setStatusBarAppearance({ light: true, backgroundColor: STATUS_BAR.queue })
  await game.boot()
  void hideSplashScreen()
}

/** Everything the app does once when it opens. The first screen is drawn as soon as the save has been read. */
export function startUp(): Promise<void> {
  started ??= start()
  return started
}
