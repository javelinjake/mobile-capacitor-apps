import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { warmUpPictures } from '@/components/art/warm-up'
import { STATUS_BAR_COLOR } from '@/config/theme.config'
import { game } from '@/lib/save/game'
import { checkWhatIsOwned } from '@/lib/services/shop'
import { startTelemetry } from '@/lib/services/telemetry'
import { flushGoes } from '@/lib/tables/goes'
import { loadMe } from '@/lib/tables/me'

/** The shorter side of the smallest iPad is bigger than this, and of the biggest phone smaller. In CSS px. */
const PHONE_AT_MOST = 600

let started: Promise<void> | null = null

async function start() {
  // A phone stays upright. An iPad turns, with what is on each screen in a column down the middle.
  const isPhone = Math.min(window.screen.width, window.screen.height) < PHONE_AT_MOST
  void lockOrientation(isPhone ? 'portrait' : 'any')
  void setStatusBarAppearance({ light: true, backgroundColor: STATUS_BAR_COLOR })
  await game.load()
  void hideSplashScreen()
  // Nothing on screen waits for these.
  warmUpPictures()
  void startTelemetry()
  await loadMe()
  await catchUp()
}

/** Everything the app does once when it opens. The first screen is drawn as soon as the save has been read. */
export function startUp(): Promise<void> {
  started ??= start()
  return started
}

/** On opening, and each time the app comes back: a Sunday still to go up, and anything newly paid for. */
export async function catchUp() {
  flushGoes()
  await checkWhatIsOwned()
}
