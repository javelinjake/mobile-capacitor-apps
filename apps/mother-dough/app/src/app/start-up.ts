import { hideSplashScreen, setStatusBarAppearance } from '@ld/native'
import { lockOrientation } from '@ld/native/orientation'
import { STATUS_BAR_COLOR } from '@/config/theme.config'
import { flushJar, watchJar } from '@/lib/family/jar-copies'
import { loadMe } from '@/lib/family/me'
import { findHim } from '@/lib/family/use-family'
import { game, readSave } from '@/lib/save/game'
import { checkReminders, watchReminders } from '@/lib/services/reminders'
import { checkWhatIsOwned } from '@/lib/services/shop'
import { startTelemetry } from '@/lib/services/telemetry'

/** The shorter side of the smallest iPad is bigger than this, and of the biggest phone smaller. In CSS px. */
const PHONE_AT_MOST = 600

let started: Promise<void> | null = null

/** An empty jar may be a new player's, or it may be somebody whose save has gone. The server knows, if anybody was ever here. */
export async function lookForHim() {
  if (game.getView().status === 'ready' && !readSave().starter)
    await findHim().catch(() => false)
}

async function start() {
  // A phone stays upright. An iPad turns, with the game in a column down the middle.
  const isPhone = Math.min(window.screen.width, window.screen.height) < PHONE_AT_MOST
  void lockOrientation(isPhone ? 'portrait' : 'any')
  void setStatusBarAppearance({ light: false, backgroundColor: STATUS_BAR_COLOR })
  // Who this phone is comes first, so a jar changed in the first second is sent as theirs.
  await loadMe()
  await game.load()
  void hideSplashScreen()
  watchJar()
  watchReminders()
  // Nothing on screen waits for these.
  void startTelemetry()
  void lookForHim()
  await catchUp()
}

/** Everything the app does once when it opens. The first screen is drawn as soon as the save has been read. */
export function startUp(): Promise<void> {
  started ??= start()
  return started
}

/** On opening, and each time the app comes back: a copy of the jar still to send, and anything newly paid for. */
export async function catchUp() {
  flushJar()
  await Promise.all([checkReminders(), checkWhatIsOwned()])
}
