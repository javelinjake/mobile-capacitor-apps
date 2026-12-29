import { expect, it } from 'vitest'
import { cameUpBy, hasGone, inPounds, inWords, oneOf, personById, wantsOne } from '../src'
import { thing } from './helpers'

it.each([[0, '£0'], [0.5, '50p'], [1, '£1'], [1.2, '£1.20'], [8, '£8'], [8.5, '£8.50'], [1100, '£1,100'], [12345.5, '£12,345.50']])('says £%d as %s', (price, words) => {
  expect(inPounds(price)).toBe(words)
})

it('gets a and an right', () => {
  expect(oneOf(thing('Milk jug'))).toBe('a milk jug')
  expect(oneOf(thing('Armchair'))).toBe('an armchair')
})

it('talks about everybody properly', () => {
  expect(wantsOne(personById('pat'), thing('Teacup'))).toBe('Pat wants a teacup.')
  expect(wantsOne(personById('twins'), thing('Teacup'))).toBe('The twins want a teacup.')
  expect(hasGone(personById('twins'))).toBe('The twins have gone')
  expect(cameUpBy(personById('pat'), 18)).toBe('She’s come up £18 already.')
  expect(cameUpBy(personById('mo'), 4)).toBe('They’ve come up £4 already.')
})

it('counts in words up to twelve', () => {
  expect(inWords(4)).toBe('four')
  expect(inWords(9, true)).toBe('Nine')
  expect(inWords(38)).toBe('38')
})
