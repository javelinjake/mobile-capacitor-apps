import type { Shell } from '@/lib/prefs'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { contrastRatio } from '@ld/utils/color/contrast'
import { describe, expect, it } from 'vitest'
import { SHELLS } from '@/lib/prefs'

const ASSETS = join(import.meta.dirname, '../../src/assets')
const [shared, base, fromTheBook] = ['shared.css', 'base.css', 'pages/book.css'].map(file => readFileSync(join(ASSETS, file), 'utf8')) as [string, string, string]

const coloursIn = (rules: string) => Object.fromEntries([...rules.matchAll(/--color-([\w-]+): (#[0-9A-F]{6})/gi)].map(([, name, colour]) => [name!, colour!]))
/** What one of them changes. */
const ownColours = (shell: Shell) => coloursIn((base + fromTheBook).split(`[data-shell="${shell}"] {`)[1]?.split('}')[0] ?? '')
/** On top of the words’ ink, everything there can be underneath: the plastic, its lines, and a grain or a sheen if it has one. */
const UNDER = ['shell', 'shell-line', 'shell-shade', 'shell-light']

describe('the plastics the handheld comes in', () => {
  it.each(SHELLS)('can be read on wherever the words fall: %s', (shell) => {
    // 1. Set up: what it is made of, and what it leaves as it was
    const own = ownColours(shell)
    const all = { ...coloursIn(shared), ...own }
    const under = UNDER.filter(name => !['shell-shade', 'shell-light'].includes(name) || own[name])

    // 2. Do one thing: hold its words against each of them, and the letters on A and B against the buttons
    const words = under.map(name => contrastRatio(all['shell-ink']!, all[name]!))
    const letters = ['button-a', 'button-b'].map(name => contrastRatio('#2A1F3D', all[name]!))

    // 3. Check: five to one on every one, as the style sheet says, and what letters that size need on a button
    expect(Math.min(...words)).toBeGreaterThanOrEqual(5)
    expect(Math.min(...letters)).toBeGreaterThanOrEqual(4.5)
  })

  it('are each a colour of their own', () => {
    // 1. Set up: every one but sand, which is what the rest are changes to

    // 2. Do one thing: see what each is mostly made of
    const colours = SHELLS.slice(1).map(shell => ownColours(shell).shell)

    // 3. Check: each has one, and no two the same, nor the same as sand
    expect(colours).not.toContain(undefined)
    expect(new Set([...colours, coloursIn(shared).shell]).size).toBe(SHELLS.length)
  })
})
