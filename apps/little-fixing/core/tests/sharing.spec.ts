import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { bigDayWords, setUps, village } from '../src'
import { KINDS } from '../src/simulate'
import { HAS_ITS_OWN_COPY } from '../vitest.config'

describe('test files that share what they have read', () => {
  it('leaves out every one that puts another file in the place of a real one, or the rest would get it too', () => {
    // 1. Set up: every test file there is
    const files = readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' }).filter(name => name.endsWith('.spec.ts'))

    // 2. Do one thing: find the ones that swap a file
    const swapping = files.filter(name => /^\s*vi\.(?:mock|doMock)\(/m.test(readFileSync(join(import.meta.dirname, name), 'utf8'))).map(name => `tests/${name}`)

    // 3. Check: each has a copy of its own
    expect(files.length).toBeGreaterThan(100)
    expect(swapping.length).toBeGreaterThan(0)
    expect(swapping.filter(name => !HAS_ITS_OWN_COPY.includes(name))).toEqual([])
  })

  it('cannot change a number, a word or a list in the game, or the next file would be given it changed', () => {
    // 1. Set up: a price, a day with other people’s words, a job taken away and a kind of player who goes without the bike
    const changes = [
      () => { village.places[1]!.costs = 1 },
      () => { bigDayWords['marrow-show'] = bigDayWords['long-table']! },
      () => { delete setUps['long-table'] },
      () => { village.parts.pop() },
      () => { KINDS[0]!.without.push('bike') },
    ]

    // 2. Do one thing: try each of them
    const went = changes.map((change) => {
      try {
        change()
        return 'changed'
      }
      catch {
        return 'refused'
      }
    })

    // 3. Check: every one is refused, there and then
    expect(went).toEqual(changes.map(() => 'refused'))
  })
})
