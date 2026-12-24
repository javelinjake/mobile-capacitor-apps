import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { STATUS_BAR_COLOR } from '@/config/theme.config'
import { game } from '@/lib/save/game'
import { setReminders } from '@/lib/services/reminder'
import { checkWhatIsOwned } from '@/lib/services/shop'
import { startTelemetry } from '@/lib/services/telemetry'

let started: Promise<void> | null = null

async function start() {
  void lockOrientation('portrait')
  void setStatusBarAppearance({ light: true, backgroundColor: STATUS_BAR_COLOR })
  await game.load()
  void hideSplashScreen()
  // Nothing on screen waits for these.
  void startTelemetry()
  void catchUp()
}

/** Everything the app does once when it opens. The first screen is drawn as soon as the save has been read. */
export function startUp(): Promise<void> {
  started ??= start()
  return started
}

/** On opening, and each time the app comes back: anything newly paid for, and reminders for the next two weeks. */
export async function catchUp() {
  await checkWhatIsOwned()
  await setReminders()
}
