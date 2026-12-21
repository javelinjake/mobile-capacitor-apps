import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * One route of Vercel's Build Output API (version 3). `src` is a regular expression for the whole path. A route with
 * `continue` only adds headers and lets the request carry on; `handle: 'filesystem'` serves a file when one matches.
 */
export interface Route {
  src?: string
  dest?: string
  headers?: Record<string, string>
  continue?: boolean
  handle?: 'filesystem'
}

const REVALIDATE = 'public, max-age=0, must-revalidate'

/**
 * How a client app is served: headers, `/api` forwarded to its api (so the browser only ever talks to its own origin
 * and the session cookie is first-party), and every path that is not a file falling back to the app.
 *
 * It is written by the build rather than kept in `vercel.ts`, because Vercel reads `vercel.ts` without running it:
 * a value it would have to work out (the api's address from `API_ORIGIN`) fails its schema check.
 */
export function webRoutes(apiOrigin: string | undefined): Route[] {
  const origin = apiOrigin?.trim().replace(/\/+$/, '')
  return [
    {
      src: '^/(.*)$',
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=()',
        'Content-Security-Policy': 'frame-ancestors \'none\'',
      },
      continue: true,
    },
    // Hashed build output never changes under the same name.
    { src: '^/assets/(.*)$', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    // These must be re-checked on every visit, or a new release would not reach installed apps.
    { src: '^/(index\\.html)?$', headers: { 'Cache-Control': REVALIDATE }, continue: true },
    { src: '^/sw\\.js$', headers: { 'Cache-Control': REVALIDATE, 'Service-Worker-Allowed': '/' }, continue: true },
    { src: '^/manifest\\.webmanifest$', headers: { 'Cache-Control': REVALIDATE }, continue: true },
    { src: '^/config\\.js$', headers: { 'Cache-Control': 'no-cache' }, continue: true },
    // iOS fetches this to verify Universal Links. It has no extension, so say what it is.
    { src: '^/\\.well-known/apple-app-site-association$', headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' }, continue: true },
    { src: '^/\\.well-known/assetlinks\\.json$', headers: { 'Cache-Control': 'public, max-age=3600' }, continue: true },
    // Order matters: the api first, then the files, then every other path that is not a file opens the app.
    ...(origin ? [{ src: '^/api/(.*)$', dest: `${origin}/api/$1` }] : []),
    { handle: 'filesystem' },
    { src: '^/((?!assets/|\\.well-known/|.*\\..*).*)$', dest: '/index.html' },
  ]
}

/** Turns the app's `dist` into `.vercel/output`, which Vercel serves as it is in place of its own build output. */
export function writeBuildOutput(appDir: string, apiOrigin: string | undefined) {
  const output = resolve(appDir, '.vercel/output')
  rmSync(output, { recursive: true, force: true })
  mkdirSync(output, { recursive: true })
  cpSync(resolve(appDir, 'dist'), resolve(output, 'static'), { recursive: true })
  writeFileSync(resolve(output, 'config.json'), `${JSON.stringify({ version: 3, routes: webRoutes(apiOrigin) }, null, 2)}\n`)
}
