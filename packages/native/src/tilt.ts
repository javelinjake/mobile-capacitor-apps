/**
 * Which way the phone leans, left or right, from the browser's tilt events. It works the same in the app and in a
 * browser. iPhones ask the player first, and only from a tap, so call `requestTilt` from a button. Phones that never
 * report a tilt (most laptops, some browsers) say nothing: wait a moment for a first reading before relying on it.
 */

export type TiltAccess = 'granted' | 'denied' | 'unsupported'

interface OrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied' | 'default'>
}

function orientationEvent(): (typeof DeviceOrientationEvent & OrientationEventWithPermission) | null {
  return typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined' ? window.DeviceOrientationEvent : null
}

/** Asks to read the tilt. On iPhone this must run inside a tap; elsewhere it is granted without asking. */
export async function requestTilt(): Promise<TiltAccess> {
  const event = orientationEvent()
  if (!event)
    return 'unsupported'
  if (typeof event.requestPermission !== 'function')
    return 'granted'
  try {
    return (await event.requestPermission()) === 'granted' ? 'granted' : 'denied'
  }
  catch {
    return 'denied'
  }
}

/**
 * How far the phone leans, from -1 (fully left) to 1 (fully right), from the browser's left-right angle in degrees.
 * `maxDegrees` is the lean that counts as fully over. Turned on its side, the screen's left-right is the other axis.
 */
export function leanFrom(reading: { beta: number | null, gamma: number | null }, maxDegrees: number, screenAngle = 0): number {
  const angle = ((screenAngle % 360) + 360) % 360
  const degrees = angle === 90 ? reading.beta : angle === 270 ? (reading.beta === null ? null : -reading.beta) : angle === 180 ? (reading.gamma === null ? null : -reading.gamma) : reading.gamma
  if (degrees === null || !Number.isFinite(degrees) || maxDegrees <= 0)
    return 0
  return Math.max(-1, Math.min(1, degrees / maxDegrees))
}

/** How far the screen is turned, in degrees. iOS Safari before 16.4 has only the older `window.orientation`. */
function screenAngle(): number {
  if (typeof screen !== 'undefined' && screen.orientation)
    return screen.orientation.angle
  const older = (window as { orientation?: unknown }).orientation
  return typeof older === 'number' ? older : 0
}

/**
 * Calls back with the lean (see `leanFrom`) on every reading. A reading with no angles at all (what a laptop sends
 * once when it has no sensor) is not a lean, so it is skipped. Returns a function that stops listening.
 */
export function watchTilt(onLean: (lean: number) => void, { maxDegrees = 30 }: { maxDegrees?: number } = {}): () => void {
  if (!orientationEvent())
    return () => {}
  const listener = (event: DeviceOrientationEvent) => {
    if (event.beta === null && event.gamma === null)
      return
    onLean(leanFrom(event, maxDegrees, screenAngle()))
  }
  window.addEventListener('deviceorientation', listener)
  return () => window.removeEventListener('deviceorientation', listener)
}
