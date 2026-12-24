import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { STATUS_BAR_COLOR } from '@/config/theme.config'
import { game } from '@/lib/save/game'
import { shop } from '@/lib/services/shop'
import { startTelemetry } from '@/lib/services/telemetry'

let started: Promise<void> | null = null

async function start() {
  void lockOrientation('portrait')
  void setStatusBarAppearance({ light: true, backgroundColor: STATUS_BAR_COLOR })
  await game.load()
  game.change(save => ({ ...save, launches: save.launches + 1 }))
  void hideSplashScreen()
  // Nothing on screen waits for these.
  void startTelemetry()
  void shop.checkOwned()
}

/** Everything the app does once when it opens. The first screen is drawn as soon as the save has been read. */
export function startUp(): Promise<void> {
  started ??= start()
  return started
}
