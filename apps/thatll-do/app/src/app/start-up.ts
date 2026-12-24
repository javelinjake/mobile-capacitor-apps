import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { STATUS_BAR_COLOR } from '@/config/theme.config'
import { game } from '@/lib/save/game'
import { checkWhatIsOwned } from '@/lib/services/shop'
import { startTelemetry } from '@/lib/services/telemetry'

/** The shorter side of the smallest iPad is bigger than this, and of the biggest phone smaller. In CSS px. */
const PHONE_AT_MOST = 600

let started: Promise<void> | null = null

async function start() {
  // A phone stays upright. An iPad turns, and the field is drawn to fit whichever way round it is.
  const isPhone = Math.min(window.screen.width, window.screen.height) < PHONE_AT_MOST
  void lockOrientation(isPhone ? 'portrait' : 'any')
  void setStatusBarAppearance({ light: false, backgroundColor: STATUS_BAR_COLOR })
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

/** On opening, and each time the app comes back: anything newly paid for, and any goes at the trial not sent yet. */
export async function catchUp() {
  await checkWhatIsOwned()
  // Nobody without a table has anything to send, so for them the api client never loads.
  if (game.getView().save.entry) {
    const { sendWaiting } = await import('@/lib/trial/goes')
    await sendWaiting()
  }
}
