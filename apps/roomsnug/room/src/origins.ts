/**
 * Which web pages may talk to the room server. `ALLOWED_ORIGINS` is a comma separated list; `*` on its own allows
 * every origin and is for local development. The native apps are pages too: `capacitor://localhost` on iOS and
 * `https://localhost` on Android.
 */
export function parseOrigins(list: string | undefined): string[] {
  return (list ?? '').split(',').map(origin => origin.trim().toLowerCase().replace(/\/+$/, '')).filter(Boolean)
}

/**
 * Whether a request may go ahead. A browser always says which page a cross-site request or a WebSocket came from,
 * so a request with no `Origin` is not from a page (curl, a server, a test) and has nothing a list could protect.
 */
export function originAllowed(origin: string | null, allowed: readonly string[]): boolean {
  if (origin === null)
    return true
  return allowed.includes('*') || allowed.includes(origin.toLowerCase())
}

/** The CORS headers for an allowed request. There are no cookies here, so credentials are never allowed. */
export function corsHeaders(origin: string | null, allowed: readonly string[]): Record<string, string> {
  if (origin === null || !originAllowed(origin, allowed))
    return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Expose-Headers': 'Retry-After',
    'Vary': 'Origin',
  }
}

/** What a preflight is told on top of the CORS headers. */
export const PREFLIGHT_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
}
