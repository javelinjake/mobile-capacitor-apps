import type { Part, Showing } from '../src'
import { describe, expect, it } from 'vitest'
import { fitMistakes, goesBackwards, kindWords, mistakeLook, mistakeWords, neatWords, village } from '../src'
import { suits, suitsFit } from '../src/check'

/** Everything that can go wrong with a part, by what it asks of you. Any of them can be made of the wrong plastic. */
function canGoWrong({ skills = [], eachPiece = [], fit }: Part): Showing[] {
  const asks = [...skills, ...eachPiece.flat()]
  return ['droops', ...fit ? fitMistakes(fit) : [], ...asks.includes('way') ? ['snapped' as const] : [], ...asks.includes('shape') ? ['sticks-out' as const] : [], ...asks.includes('gears') ? ['backwards' as const] : []]
}

describe('what you see when it goes wrong', () => {
  it('has words of its own for every repair and everything that can go wrong with it', () => {
    // 1. Set up: the sixty, and what can go wrong with each
    const wanted = village.parts.map(part => [part.id, canGoWrong(part).sort()])

    // 2. Do one thing: see which there are words for
    const written = village.parts.map(({ id }) => [id, Object.keys(mistakeWords[id] ?? {}).sort()])

    // 3. Check: just those. None is missing, and none is for something that cannot happen
    expect(written).toEqual(wanted)
    expect(Object.keys(mistakeWords)).toHaveLength(60)
  })

  it('never says the same thing twice', () => {
    // 1. Set up: every one of those lines, and the kind ones
    const lines = [...Object.values(mistakeWords).flatMap(looks => Object.values(looks)), ...Object.values(kindWords).flat(), ...Object.values(neatWords).flat()]

    // 2. Do one thing: count the different ones
    const different = new Set(lines)

    // 3. Check: all of them
    expect(different.size).toBe(lines.length)
  })

  it('sounds like what it looks like', () => {
    // 1. Set up: the three that come with a sound or a bit of string
    const signs: [Showing, RegExp][] = [['too-tight', /squeak/], ['too-loose', /rattle/], ['snapped', /string/]]

    // 2. Do one thing: read every line for each
    const quiet = signs.flatMap(([showing, sign]) => Object.entries(mistakeWords).filter(([, looks]) => looks[showing] && !sign.test(looks[showing])).map(([id]) => id))

    // 3. Check: they all squeak, rattle, or are tied up
    expect(quiet).toEqual([])
  })

  it('does not name a plastic, or say which would have been right', () => {
    // 1. Set up: every line that shows, and every clue about a fit
    const lines = [...Object.values(mistakeWords).flatMap(looks => Object.values(looks)), ...village.parts.flatMap(({ fitClue }) => fitClue ?? [])]

    // 2. Do one thing: look for one
    const named = lines.filter(line => /\b(?:PLA|PETG|TPU|ASA)\b|nylon|plastic/i.test(line))

    // 3. Check: nothing
    expect(named).toEqual([])
  })

  it('has something to say about a part that has no words yet', () => {
    // 1. Set up: something from a village nobody has written
    // 2. Do one thing: look at it, each way it could be wrong
    const lines = [...(['droops', 'too-tight', 'too-loose', 'snapped', 'sticks-out', 'backwards'] as const).map(showing => mistakeLook('a-spoon', showing)), mistakeLook('a-spoon', 'backwards', 'butter-churn')]

    // 3. Check: seven lines, and the last is about what its gears are for
    expect(new Set(lines).size).toBe(7)
    expect(lines[6]).toBe(goesBackwards['butter-churn']!.words)
  })
})

describe('the clue about the fit', () => {
  it('points at one kind of fit for each of the eighteen, and it is the right one', () => {
    // 1. Set up: the seventeen repairs, and the lens gear
    const parts = village.parts.filter(({ fit }) => fit)

    // 2. Do one thing: read what each of them says
    const wrong = parts.filter(({ fit, fitClue }) => suitsFit(fitClue!).join() !== fit)

    // 3. Check: nobody could be told two things at once
    expect([parts.length, wrong.map(({ name }) => name)]).toEqual([18, []])
  })

  it('never points at a plastic the job is not for', () => {
    // 1. Set up: the same eighteen, read the way the check reads the other clue
    const parts = village.parts.filter(({ fit }) => fit)

    // 2. Do one thing: see which plastics their words suit
    const misleading = parts.filter(({ fitClue, plastic }) => suits(fitClue!).some(suited => suited !== plastic))

    // 3. Check: none of them muddles it
    expect(misleading.map(({ name }) => name)).toEqual([])
  })
})
