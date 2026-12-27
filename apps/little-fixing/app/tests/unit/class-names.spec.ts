import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ASSETS = join(import.meta.dirname, '../../src/assets')

/** Every class that a sheet has a rule of its own for: `.lf-pegs {`, and not `.lf-board .lf-pegs {`, or `.lf-pegs {` inside another. */
function namedIn(css: string): Set<string> {
  const named = new Set<string>()
  const inside: string[] = []
  for (const [, words, mark] of css.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]*)([{};])/g)) {
    if (mark === '}')
      inside.pop()
    if (mark !== '{')
      continue
    // `@layer` and `@container` say when, and not to what.
    if (inside.every(outer => outer.startsWith('@')))
      words!.split(',').map(one => one.trim()).filter(one => /^\.lf-[\w-]+$/.test(one)).forEach(one => named.add(one))
    inside.push(words!.trim())
  }
  return named
}

describe('the names in the style sheets', () => {
  it('are never used by two of them for two different things', () => {
    // 1. Set up: every sheet there is, for the pages and for everything else
    const files = readdirSync(ASSETS, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.css')).map(file => [file, readFileSync(join(ASSETS, file), 'utf8')] as const)

    // 2. Do one thing: note which sheets each name has a rule of its own in
    const places = Map.groupBy(files.flatMap(([file, css]) => [...namedIn(css)].map(name => ({ name, file }))), ({ name }) => name)

    // 3. Check: one sheet for each. All of them are on every page, so a name in two of them is two looks on one thing
    expect(files.length).toBeGreaterThan(10)
    expect(places.size).toBeGreaterThan(100)
    expect([...places].filter(([, where]) => where.length > 1).map(([name, where]) => [name, ...where.map(({ file }) => file)])).toEqual([])
  })
})
