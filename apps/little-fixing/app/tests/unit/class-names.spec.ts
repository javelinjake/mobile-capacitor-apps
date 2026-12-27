import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ASSETS = join(import.meta.dirname, '../../src/assets')

/** Every class that a sheet has a rule of its own for: `.lf-pegs {`, and not `.lf-board .lf-pegs {`, or `.lf-pegs {` inside another. */
const namedIn = (css: string) => new Set(rulesIn(css).map(({ name }) => name))

/** Each of those rules, and whether it is only for some sizes of screen, or shared with other names. */
function rulesIn(css: string): { name: string, isForSome: boolean }[] {
  const rules: { name: string, isForSome: boolean }[] = []
  const inside: string[] = []
  for (const [, words, mark] of css.replaceAll(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]*)([{};])/g)) {
    if (mark === '}')
      inside.pop()
    if (mark !== '{')
      continue
    // `@layer` and `@container` say when, and not to what.
    if (inside.every(outer => outer.startsWith('@')))
      words!.split(',').map(one => one.trim()).filter(one => /^\.lf-[\w-]+$/.test(one)).forEach(name => rules.push({ name, isForSome: words!.includes(',') || inside.some(outer => !outer.startsWith('@layer')) }))
    inside.push(words!.trim())
  }
  return rules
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
  it('come before what the larger words change about them, because of two equal rules the later one wins', () => {
    // 1. Set up: the list of sheets, in the order they are read
    const base = readFileSync(join(ASSETS, 'base.css'), 'utf8')

    // 2. Do one thing: find the last of the game's own
    const last = [...base.matchAll(/@import "(\.\/[^"]+)"/g)].at(-1)![1]

    // 3. Check: the larger words
    expect(last).toBe('./pages/larger-words.css')
  })

  it('are never used twice in one of them for two different things', () => {
    // 1. Set up: every sheet there is
    const files = readdirSync(ASSETS, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.css')).map(file => [file, readFileSync(join(ASSETS, file), 'utf8')] as const)

    // 2. Do one thing: count the rules each name has of its own in one sheet, less any that are only for some screens or are shared
    const twice = files.flatMap(([file, css]) => [...Map.groupBy(rulesIn(css).filter(({ isForSome }) => !isForSome), ({ name }) => name)].filter(([, rules]) => rules.length > 1).map(([name]) => `${name} in ${file}`))

    // 3. Check: one each, so nobody has taken a name that was there already
    expect(twice).toEqual([])
  })
})
