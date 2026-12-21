/**
 * Pure parts of the Mac release script (`tooling/native/release.ts`), kept apart so they are tested.
 */

export type ReleasePlatform = 'ios' | 'android'
export type ReleaseEnv = 'staging' | 'prod'

export function parseReleaseArgs(argv: string[], env: string | undefined): { platform: ReleasePlatform, appEnv: ReleaseEnv } {
  const platform = argv[0]
  if (platform !== 'ios' && platform !== 'android')
    throw new Error('Usage: pnpm release:ios | pnpm release:android   (APP_ENV=staging for a staging build; default prod)')
  const appEnv = env?.trim() || 'prod'
  if (appEnv !== 'staging' && appEnv !== 'prod')
    throw new Error(`Store builds are staging or prod, not "${appEnv}". Use cap:dev:${platform} for a dev build.`)
  return { platform, appEnv }
}

export interface KeystoreProperties {
  storeFile: string
  storePassword: string
  keyAlias: string
  keyPassword: string
}

/** Reads `android/keystore.properties` (gitignored). `storeFile` is relative to the `android/` folder. */
export function parseKeystoreProperties(text: string): KeystoreProperties {
  const values = Object.fromEntries(text.split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=')
      return index < 0 ? [line, ''] : [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    }))
  const missing = ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'].filter(key => !values[key])
  if (missing.length > 0)
    throw new Error(`android/keystore.properties is missing ${missing.join(', ')}. See docs/native-release.md, "Android signing".`)
  return values as unknown as KeystoreProperties
}

/** Gradle's own signing properties, so the upload key signs the bundle without a signingConfig in build.gradle. */
export function gradleSigningArgs(keystore: KeystoreProperties, storePath: string): string[] {
  return [
    `-Pandroid.injected.signing.store.file=${storePath}`,
    `-Pandroid.injected.signing.store.password=${keystore.storePassword}`,
    `-Pandroid.injected.signing.key.alias=${keystore.keyAlias}`,
    `-Pandroid.injected.signing.key.password=${keystore.keyPassword}`,
  ]
}

/** A store build talks to a real api over https. The simulator's localhost is for dev builds only. */
export function checkReleaseApiUrl(apiUrl: string | undefined, appEnv: ReleaseEnv): string | undefined {
  if (!apiUrl)
    return `environments.${appEnv}.apiUrl is empty in app.meta.ts. Set it to the api's https address.`
  if (!/^https:\/\/[^/]+/.test(apiUrl))
    return `environments.${appEnv}.apiUrl must be an https address, not ${apiUrl}.`
  return undefined
}

/**
 * An app with a room server (`room` in the registry) is only a game once it can reach it: without an address the
 * build succeeds and the app stops at launch.
 */
export function checkRoomUrl(roomUrl: string | undefined): string | undefined {
  if (!/^https:\/\/[^/]+/.test(roomUrl?.trim() ?? ''))
    return 'VITE_ROOM_URL must be the https address of the room server (set it in .env.production or the shell).'
  return undefined
}

/**
 * The environment a store build or a live update builds the web bundle with. `VITE_API_URL` is the identity's api:
 * Vite prefers a `VITE_API_URL` from `.env.local` or the shell over app.meta.ts, so without it a prod bundle could
 * talk to staging while the log says prod.
 */
export function releaseBuildEnv(input: { appEnv: ReleaseEnv, buildNumber: string, apiUrl: string | null }): Record<string, string> {
  // An app with no api still builds live (never mock data), with no address to leak in from elsewhere.
  if (input.apiUrl === null)
    return { APP_ENV: input.appEnv, BUILD_NUMBER: input.buildNumber, VITE_DATA_MODE: 'live', VITE_API_URL: '' }
  return { APP_ENV: input.appEnv, BUILD_NUMBER: input.buildNumber, VITE_DATA_MODE: 'live', VITE_API_URL: input.apiUrl }
}

/** Whether the registry gives the app at `appPath` (relative to the repo root) a room server. */
export function registryHasRoom(apps: ReadonlyArray<{ path: string, room?: unknown }>, appPath: string): boolean {
  return Boolean(apps.find(app => app.path === appPath)?.room)
}

/** Whether the registry gives the app at `appPath` (relative to the repo root) an api. Unlisted apps are assumed to. */
export function registryHasApi(apps: ReadonlyArray<{ path: string, api?: unknown }>, appPath: string): boolean {
  const entry = apps.find(app => app.path === appPath)
  return entry ? Boolean(entry.api) : true
}

/** Every one of Google's sample AdMob ids (app ids and ad units) belongs to this publisher. */
const GOOGLE_SAMPLE_PUBLISHER = 'ca-app-pub-3940256099942544'

/**
 * What the web build will see, as Vite reads it for a production build: the `.env`, `.env.local`, `.env.production` and
 * `.env.production.local` files in the app folder, later ones winning, and the shell's own variables over all of them.
 * `files` maps each file name to its text (missing ones left out), so this stays pure.
 */
export function viteProductionEnv(files: Record<string, string>, shell: Record<string, string | undefined>): Record<string, string> {
  const values: Record<string, string> = {}
  for (const name of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    for (const line of (files[name] ?? '').split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([\w.]+)\s*=(.*)$/.exec(line)
      if (match && !line.trim().startsWith('#'))
        values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2')
    }
  }
  for (const [key, value] of Object.entries(shell)) {
    if (value !== undefined)
      values[key] = value
  }
  return values
}

/**
 * What a production store build must have that a staging one may leave out. Returns the problems, empty when ready:
 * - The privacy policy and terms pages: both stores reject an app with purchases and no privacy policy in it.
 * - With ads on, the app's own AdMob app id and rewarded unit for this platform. Google's sample ones show only test
 *   ads, which earn nothing, and never call the server back, so no player would ever be paid for watching one.
 * - With Google sign-in on, Google's web client id for an Android build. Without it the button is hidden, and guests
 *   would have only email to save with.
 */
export function checkProductionRelease(input: { platform: ReleasePlatform, ads: boolean, admobAppId: string, googleSignIn?: boolean, env: Record<string, string | undefined> }): string[] {
  const { platform, ads, admobAppId, googleSignIn, env } = input
  const problems: string[] = []
  for (const key of ['VITE_PRIVACY_URL', 'VITE_TERMS_URL']) {
    if (!/^https:\/\/\S+/.test(env[key]?.trim() ?? ''))
      problems.push(`${key} must be the https address of the page (set it in .env.production or the shell).`)
  }
  if (ads) {
    if (!admobAppId || admobAppId.startsWith(GOOGLE_SAMPLE_PUBLISHER))
      problems.push(`admob.${platform}AppId in app.meta.ts is Google's sample id. Set the app's own id from the AdMob console.`)
    const unitKey = platform === 'ios' ? 'VITE_ADMOB_REWARDED_IOS' : 'VITE_ADMOB_REWARDED_ANDROID'
    const unit = env[unitKey]?.trim() ?? ''
    if (!unit || unit.startsWith(GOOGLE_SAMPLE_PUBLISHER))
      problems.push(`${unitKey} must be the app's own rewarded ad unit id, not empty or one of Google's samples.`)
  }
  if (googleSignIn && platform === 'android' && !/\.apps\.googleusercontent\.com$/.test(env.VITE_GOOGLE_WEB_CLIENT_ID?.trim() ?? ''))
    problems.push('VITE_GOOGLE_WEB_CLIENT_ID must be the Web client id from Google Cloud (it ends .apps.googleusercontent.com), the same as the api\'s GOOGLE_CLIENT_ID.')
  return problems
}

/**
 * Google Play allows 500 characters of release notes per language, the App Store 4,000. One text goes to both, so it
 * keeps to the smaller.
 */
export const STORE_NOTES_LIMIT = 500

/** Where the public "What's new" text for a version lives, relative to the app folder. */
export function storeNotesPath(version: string) {
  return `store-notes/${version}.md`
}

/**
 * The public notes for this version, as they will be pasted into the stores: trimmed, never empty, never over Play's
 * limit. `text` is the file's contents, or undefined when there is no file. Returns the notes or the problem.
 */
export function readStoreNotes(text: string | undefined, version: string): { notes: string } | { problem: string } {
  const path = storeNotesPath(version)
  if (text === undefined)
    return { problem: `${path} is missing. Write what is new in ${version} for players, in a few short lines (see "Versions and changelogs" in docs/native-release.md).` }
  const notes = text.replace(/\r\n/g, '\n').trim()
  if (!notes)
    return { problem: `${path} is empty.` }
  const length = [...notes].length
  if (length > STORE_NOTES_LIMIT)
    return { problem: `${path} is ${length} characters. Google Play allows ${STORE_NOTES_LIMIT}; shorten it.` }
  return { notes }
}

/** Lines of `git status --porcelain` for the native folders. Anything there would be lost by the restore step. */
export function dirtyNativeFiles(porcelain: string): string[] {
  return porcelain.split('\n').map(line => line.trimEnd()).filter(Boolean)
}
