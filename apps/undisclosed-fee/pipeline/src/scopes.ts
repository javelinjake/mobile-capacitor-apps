import type { Scope } from '@ld/ingest'
import type { SportPack } from './pack'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { folderUrl } from './sources/lists/format'

// Named load scopes: JSON files in the sport's `scopes` folder, each saying which part of the sport to load.

const dirOf = (pack: SportPack) => (pack.dirs.scopes ? folderUrl(pack.dirs.scopes) : null)

export function scopeNames(pack: SportPack): string[] {
  const dir = dirOf(pack)
  return dir && existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort() : []
}

/** The scope a command names, or for a sport with no scopes (one made from a bundle) the whole of it. */
export function scopeFor(pack: SportPack, name: string | undefined): Scope {
  if (name)
    return readScope(pack, name)
  if (pack.dirs.scopes)
    throw new Error(`Name a scope with --scope. Known: ${scopeNames(pack).join(', ') || 'none'}.`)
  return { name: 'all' }
}

export function readScope<S extends Scope = Scope>(pack: SportPack, name: string): S {
  const dir = dirOf(pack)
  const file = dir && new URL(`${name}.json`, dir)
  if (!file || !/^[a-z0-9-]+$/.test(name) || !existsSync(file))
    throw new Error(`No scope "${name}" for ${pack.id}. Known: ${scopeNames(pack).join(', ') || 'none'}.`)
  return JSON.parse(readFileSync(file, 'utf8')) as S
}
