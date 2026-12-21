import type { SourceAdapter } from '@ld/ingest'
import type { SourceDeps, SourceFactory } from './types'
import { readdirSync } from 'node:fs'

export * from './types'

/**
 * The engine's own sources (every folder beside this file; folders starting with `_` are not sources), then the
 * sport's. Adding an engine source needs no change here; a sport's go in its pack.
 */
export async function loadAdapters(deps: SourceDeps): Promise<SourceAdapter[]> {
  const folders = readdirSync(new URL('.', import.meta.url), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('_'))
    .map(entry => entry.name)
    .sort()
  const own = await Promise.all(folders.map(async (name) => {
    const module = await import(`./${name}/index.ts`) as { default: SourceFactory }
    return module.default(deps)
  }))
  return [...own, ...Object.values(deps.pack.sources).map(factory => factory(deps))]
}
