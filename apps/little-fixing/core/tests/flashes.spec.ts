import type { Sign } from '../src'
import { describe, expect, it } from 'vitest'
import { BEAT, canRead, flashesFor, gapWords, isLitAt, learnLetter, letterAt, lettersOf, messages, messageWords, onRing, RINGS, signsAloud, signsOf, throughTheSpray } from '../src'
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

describe('the letters that a wave got in front of', () => {
  const waves = messages.flatMap(message => (message.gaps ?? []).map(gap => ({ message, gap })))

  it('are only in the last message, are new to you there, and come once each', () => {
    // 1. Set up: every letter there has been before COMING OVER
    const before = messages.slice(0, -1).map(({ words }) => words).join('')

    // 2. Do one thing: look for the letters with spray on
    const letters = waves.map(({ gap }) => gap.letter)

    // 3. Check: two of them, that nobody can know yet, so there is always something to work out
    expect(waves.map(({ message }) => message.id)).toEqual(['coming-over', 'coming-over'])
    expect(letters.filter(letter => before.includes(letter))).toEqual([])
    expect(letters.map(letter => [...messages.at(-1)!.words].filter(one => one === letter).length)).toEqual([1, 1])
  })

  it.each(waves)('can be worked out from what was caught and nothing else: $gap.letter', ({ message, gap }) => {
    // 1. Set up: the flashes that were caught
    const caught = signsOf(gap.letter).slice(0, gap.caught)

    // 2. Do one thing: look at the three letters it could be
    const starts = gap.offers.map(letter => signsOf(letter).slice(0, gap.caught))

    // 3. Check: all of them begin like that and go on after it, the right one is there, and there is something to say to each
    expect(starts).toEqual(gap.offers.map(() => caught))
    expect(gap.offers.every(letter => signsOf(letter).length > gap.caught)).toBe(true)
    expect(gap.offers).toContain(gap.letter)
    expect(Object.keys(gapWords[gap.letter]!.wrong).toSorted()).toEqual(gap.offers.filter(letter => letter !== gap.letter).toSorted())
    expect(throughTheSpray(message, '')).not.toContain(gap.letter)
  })

  it('show in the light as nothing at all, until you know them', () => {
    // 1. Set up: the last message, and how it looks to somebody who has got as far as the M
    const last = messages.at(-1)!
    const seen = [throughTheSpray(last, ''), throughTheSpray(last, 'M'), throughTheSpray(last, 'MV')]

    // 2. Do one thing: count the flashes in each
    const flashes = seen.map(words => flashesFor(words).filter(({ isLit }) => isLit).length)

    // 3. Check: it fills in as you go
    expect(seen).toEqual(['CO?ING O?ER', 'COMING O?ER', 'COMING OVER'])
    expect(flashes[1]! - flashes[0]!).toBe(2)
    expect(flashes[2]! - flashes[1]!).toBe(4)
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
