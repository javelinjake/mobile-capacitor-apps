import type { Ending } from '@ld/high-tide-core'
import { beachById } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { clipWords, lostWords, nextTry, scoopsLeft, spokenWave, wonWords } from '@/lib/words'

const beach = { ...beachById('first-paddle')!, best: 2 }
const ending = (part: Partial<Ending>): Ending => ({ left: 69, scoops: 4, wave: 5, waves: 5, notes: [], ...part })

describe('what winning says', () => {
  it('asks for half of the castle while there is less', () => {
    expect(wonWords(beach, ending({ left: 26, scoops: 1 }))).toBe('26% of the castle left, with one scoop. Keep half of it for another star.')
  })

  it('says how few scoops the last star wants', () => {
    expect(wonWords(beach, ending({}))).toBe('69% of the castle left, with four scoops. The last star’s for doing it in two.')
    expect(nextTry(beach, ending({}))).toBe(2)
  })

  it('asks for one fewer once every star is won, until there are none to take away', () => {
    expect(wonWords(beach, ending({ scoops: 2 }))).toMatch(/That’s all three stars\.$/)
    expect(nextTry(beach, ending({ scoops: 2 }))).toBe(1)
    expect(nextTry({ ...beach, best: 1 }, ending({ scoops: 1 }))).toBeUndefined()
  })

  it('never says a castle that is still up has nothing left', () => {
    expect(clipWords(ending({ left: 0.4 }))).toBe('Four scoops. 1% standing.')
  })
})

describe('what losing says', () => {
  it('names the wave and the way the water came', () => {
    expect(lostWords(ending({ left: 0, wave: 4, lost: { way: 'round', side: 'left' } }))).toBe('It went on wave four of five. Water got round the left-hand end.')
    expect(lostWords(ending({ left: 0, wave: 3, lost: { way: 'behind', side: 'behind' } }))).toBe('It went on wave three of five. Water came in from behind.')
  })

  it('says which castle, where there are two', () => {
    expect(lostWords(ending({ left: 0, lost: { way: 'over', side: 'front', castle: 'right' } }))).toBe('The right-hand castle went on wave five of five. Water came over the top.')
  })

  it('says it in the clip too', () => {
    expect(clipWords(ending({ left: 0, scoops: 0, wave: 2 }))).toBe('No scoops. Washed away on wave two.')
  })
})

it('counts one scoop as one', () => {
  expect([scoopsLeft(1), scoopsLeft(6), scoopsLeft(0)]).toEqual(['1 scoop left', '6 scoops left', '0 scoops left'])
})

it('reads a wave out in short sentences', () => {
  expect(spokenWave({ wave: 3, left: 84.6, side: 'right' })).toBe('Wave three. 85% standing. Water on the right.')
  expect(spokenWave({ wave: 1, left: 100 })).toBe('Wave one. 100% standing. It’s dry.')
})
