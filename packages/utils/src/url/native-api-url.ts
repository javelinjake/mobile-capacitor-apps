/**
 * Whether a native build may use this api address: https, or plain http to this machine for a dev build (the
 * simulator reaches the Mac at `localhost`, and a phone on USB does too after `adb reverse`). Anything else over http
 * would send the session token in the clear, and iOS refuses it anyway.
 */
export function isNativeApiUrl(url: string): boolean {
  return /^https:\/\/[^\s/]+(?:\/\S*)?$/.test(url) || /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/\S*)?$/.test(url)
}
