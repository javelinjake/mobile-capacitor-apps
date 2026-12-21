/**
 * The web app's address as a native build knows it, for links people send each other and links in emails. On the web
 * the app can use the page's own origin, but inside the native shell that is `localhost`, which opens nothing for
 * anyone else. So a native build takes it from `hostname` in `app.meta.ts`, and an explicit `VITE_FRONTEND_URL`
 * still wins. Empty when there is neither.
 */
export function nativeFrontendUrl(explicit: string | undefined, hostname: string | undefined): string {
  const host = hostname?.trim()
  return explicit?.trim() || (host ? `https://${host}` : '')
}
