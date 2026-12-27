import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ASSETS = join(import.meta.dirname, '../../src/assets')
const styles = readdirSync(ASSETS, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.css')).map(file => readFileSync(join(ASSETS, file), 'utf8'))
const PLUM = '#2A1F3D'

/** How bright a colour is, from 0 to 1, going by how bright it looks. */
function brightness(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map(part => part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}

function contrast(one: string, other: string): number {
  const [dark, light] = [brightness(one), brightness(other)].sort((a, b) => a - b)
  return (light! + 0.05) / (dark! + 0.05)
}

/** Each plastic the handheld can be printed in, with every colour that words on it can lie over. */
const shells = styles.flatMap(css => [...css.matchAll(/\[data-shell="(\w+)"\] \{([^}]+--color-shell:[^}]+)\}/g)]).map(([, name, inside]) => ({
  name: name!,
  ink: inside!.match(/--color-shell-ink: (#\w{6})/)?.[1] ?? PLUM,
  under: [...inside!.matchAll(/--color-shell(?:-line|-shade|-light)?: (#\w{6})/g)].map(([, hex]) => hex!),
}))

describe('the plastics the handheld comes in', () => {
  it('all have words you can read, on their darker lines as well as between them', () => {
    // 1. Set up: every plastic in the style sheets
    const names = shells.map(({ name }) => name)

    // 2. Do one thing: measure the words against each colour they can lie over
    const faint = shells.flatMap(({ name, ink, under }) => under.map(hex => ({ name, hex, by: contrast(ink, hex) }))).filter(({ by }) => by < 5)

    // 3. Check: they were all found, and none is under five to one
    expect(names).toEqual(expect.arrayContaining(['sea', 'coral', 'leaf', 'night']))
    expect(faint).toEqual([])
  })
})
