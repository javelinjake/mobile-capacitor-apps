import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

// Raw pages as fetched: `generator/.data/` (git ignores `.data/`). Only `fetch.ts` writes here; `facts.ts` reads.

export const CACHE_DIR = path.resolve(import.meta.dirname, '.data/pages')

export interface CachedPage {
  /** The title asked for. */
  asked: string
  /** The title Wikipedia answered with, after redirects. */
  title: string
  revid: number
  fetchedOn: string
  html: string
}

const file = (title: string) => path.join(CACHE_DIR, `${title.replace(/[^\w-]+/g, '_')}.json`)

export function cached(title: string): CachedPage | null {
  return existsSync(file(title)) ? JSON.parse(readFileSync(file(title), 'utf8')) as CachedPage : null
}

export function keep(page: CachedPage) {
  mkdirSync(CACHE_DIR, { recursive: true })
  writeFileSync(file(page.asked), JSON.stringify(page))
}
