import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** One product in `tooling/apps/apps.config.json`. */
export interface AppEntry {
  slug: string
  packageName: string
  path: string
  api?: { packageName: string, path: string }
  core?: { packageName: string, path: string }
  /** A product's shared client package, when the app's screens and routes live there and not in the app (an edition). */
  client?: { packageName: string, path: string }
  room?: { packageName: string, path: string }
  /** pwa: deployed to the web; playtest: a protected web build; none: native only. */
  web: 'pwa' | 'playtest' | 'none'
  /** For a pwa: the pages Lighthouse measures, each one that renders with mock data (`?mock-user=ada` signs in). */
  lighthousePaths?: string[]
  budget?: { initialJsKb: number }
  deployable: boolean
}

export const REGISTRY_PATH = 'tooling/apps/apps.config.json'

export function readRegistry(repoRoot: string): AppEntry[] {
  return (JSON.parse(readFileSync(join(repoRoot, REGISTRY_PATH), 'utf8')) as { apps: AppEntry[] }).apps
}

/** An api's local database: its slug with `-` as `_`. Its integration tests use the same name with `_test`. */
export function databaseName(slug: string) {
  return slug.replace(/-/g, '_')
}

/** Every database the api apps use, each followed by its `_test` twin, in registry order. */
export function apiDatabases(apps: AppEntry[]): string[] {
  return apps.filter(app => app.api).flatMap((app) => {
    const name = databaseName(app.slug)
    return [name, `${name}_test`]
  })
}
