import type { Sign } from '../src'
import { describe, expect, it } from 'vitest'
import { BEAT, canRead, flashesFor, isLitAt, learnLetter, letterAt, lettersOf, messages, messageWords, onRing, RINGS, signsAloud, signsOf } from '../src'
import { saveWith } from './save-with'

const everySaying = messages.flatMap(({ id, words }) => [words, ...messageWords[id].answers.flatMap(answer => [answer.words, answer.reply])])

describe('the code wheel', () => {
  it.each(messages.map(({ words }) => words))('reads %s from the flashes written down, one letter after another', (words) => {
    // 1. Set up: the flashes of every letter in it, as they are written under the light
    const written = [...words].map(letter => letter === ' ' ? null : signsOf(letter))

    // 2. Do one thing: follow each of them round the wheel
    const read = written.map(signs => signs === null ? ' ' : letterAt(signs)).join('')

    // 3. Check: it says what it says
    expect(read).toBe(words)
  })

  it('has each letter in one place and no other', () => {
    // 1. Set up: every place on every ring
    const places = Array.from({ length: RINGS }, (_, ring) => onRing(ring + 1)).flat()

    // 2. Do one thing: read all the letters off it
    const letters = places.flatMap(({ letter }) => letter ?? [])

    // 3. Check: the whole alphabet, once each, and thirty places in all
    expect(places).toHaveLength(30)
    expect(letters.toSorted().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  })

  it('stops nowhere when no letter is that long, and can be read out', () => {
    // 1. Set up: five shorts, and the four flashes of an L
    const tooMany: Sign[] = ['.', '.', '.', '.', '.']

    // 2. Do one thing: look for the first, and say the second
    const found = [letterAt(tooMany), signsAloud(signsOf('L'))]

    // 3. Check: nothing, and words
    expect(found).toEqual([null, 'short, long, short, short'])
  })

  it('remembers a letter for every message after the one you found it in', () => {
    // 1. Set up: a village where HELLO has been read
    const save = lettersOf('HELLO').reduce(learnLetter, saveWith())

    // 2. Do one thing: ask what is still to find in the next one
    const left = lettersOf('WHO IS THAT').filter(letter => !canRead(save, letter))

    // 3. Check: the H and the O are known already
    expect(left).toEqual(['W', 'I', 'S', 'T', 'A'])
  })
})

describe('the light itself', () => {
  it('flashes the same letters that are written down', () => {
    // 1. Set up: everything that is ever said with a light, either way
    // 2. Do one thing: turn each into flashes, and count them
    const lit = everySaying.map(words => flashesFor(words).filter(({ isLit }) => isLit).map(({ beats }) => beats === 1 ? '.' : '-').join(''))

    // 3. Check: they are the letters’ own, in order
    expect(lit).toEqual(everySaying.map(words => [...words.replaceAll(' ', '')].flatMap(letter => signsOf(letter)).join('')))
  })

  it('never flashes faster than twice a second, which is slow enough for anybody', () => {
    // 1. Set up: a minute of the quickest thing it says, looked at a hundred times a second
    const moments = Array.from({ length: 6000 }, (_, index) => isLitAt('HELLO', index * 10))

    // 2. Do one thing: count the times it comes on in each second
    const comesOn = moments.flatMap((isLit, index) => isLit && !moments[index - 1] ? [index] : [])
    const most = Math.max(...comesOn.map(start => comesOn.filter(index => index >= start && index < start + 100).length))

    // 3. Check: two at the very most, and it goes dark in between messages
    expect(most).toBeLessThanOrEqual(2)
    expect(BEAT).toBeGreaterThanOrEqual(300)
    expect(isLitAt('E', BEAT * 5)).toBe(false)
  })
})
