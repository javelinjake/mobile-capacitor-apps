import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SWAPS_A_FILE } from '../vitest.config'

describe('test files that share what they have read', () => {
  it('leaves out every one that puts another file in the place of a real one, or the rest would get it too', () => {
    // 1. Set up: every test file there is
    const files = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' }).filter(name => name.endsWith('.spec.ts')).sort()

    // 2. Do one thing: find the ones that swap a file
    const swapping = files.filter(name => /^\s*vi\.(?:mock|doMock)\(/m.test(readFileSync(join(import.meta.dirname, name), 'utf8')))

    // 3. Check: they are the ones with a copy of their own, and no others
    expect(files.length).toBeGreaterThan(100)
    expect(swapping.map(name => `tests/${name}`)).toEqual([...SWAPS_A_FILE].sort())
  })
})
