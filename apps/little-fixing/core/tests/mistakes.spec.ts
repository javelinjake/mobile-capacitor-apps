import type { Showing } from '../src'
import { describe, expect, it } from 'vitest'
import { canShow, everyPart, find, goesBackwards, kindWords, mistakeLook, mistakeWords, neatWords, village, wentWrong } from '../src'
import { checkMistakes, suits, suitsFit } from '../src/check'
import { isFromAway } from '../src/rules/away'

describe('what you see when it goes wrong', () => {
  it('goes by what a part asks of you: the plastic for any of them, and then its fit, its way up, its shape and its gears', () => {
    // 1. Set up: a quick job, one for each kind of fit, one with a way up, one with a drawing, one with gears, and the lens gear, which has all four
    const ids = ['gate-handle', 'crane-switch', 'reel-handle', 'hatch-catch', 'claw-finger', 'guards-whistle', 'belt-roller', 'lens-gear']

    // 2. Do one thing: ask what could show on each
    const could = ids.map(id => canShow(find(village, id)))

    // 3. Check: any of them can droop, and the rest only where there is something to get wrong
    expect(could).toEqual([
      ['droops'],
      ['droops', 'too-loose'],
      ['droops', 'too-tight', 'too-loose'],
      ['droops', 'too-tight'],
      ['droops', 'snapped'],
      ['droops', 'sticks-out'],
      ['droops', 'backwards'],
      ['droops', 'too-tight', 'snapped', 'sticks-out', 'backwards'],
    ])
  })

  it('has words of its own for every part in the game, side quests and all, and everything that can go wrong with it', () => {
    // 1. Set up: everything there is to make, and what can go wrong with each
    const parts = everyPart(village)
    const wanted = parts.map(part => [part.id, canShow(part).sort()])

    // 2. Do one thing: see which there are words for
    const written = parts.map(({ id }) => [id, Object.keys(mistakeWords[id] ?? {}).sort()])

    // 3. Check: just those. None is missing, and none is for something that cannot happen
    expect(written).toEqual(wanted)
    expect(Object.keys(mistakeWords)).toHaveLength(parts.length)
  })

  it('is asked for by the check, for any part from anywhere, in words that say what is missing', () => {
    // 1. Set up: somebody has written the owl box with nothing for when it snaps, a line for a droop that is a squeak, and Bex answering for Joyce
    const { snapped: _, ...looks } = mistakeWords['owl-box-front']!
    const seen = { ...mistakeWords, 'owl-box-front': { ...looks, 'too-tight': 'It squeaks.' }, 'a-spoon': { droops: 'It’s bent.' } }
    const said = { ...wentWrong, 'owl-box-front': { snapped: { ...wentWrong['owl-box-front']!.snapped!, who: 'Bex' as const } }, 'sledge-runner': {} }

    // 2. Do one thing: check it, and then check what there really is
    const [found, real] = [checkMistakes(village, seen, said), checkMistakes(village)]

    // 3. Check: each in plain words, and nothing wrong with the real ones
    expect(found).toEqual([
      'Owl box front has nothing to see when it snaps',
      'Owl box front has words for when it is too tight, and it never does',
      'Owl box front is for Joyce, and it is Bex who says so when it snaps',
      'Sledge runner: Marta has nothing to say when it snaps',
      '“a-spoon” has words for when it goes wrong, and is not a part',
    ])
    expect(real).toEqual([])
  })

  it('is asked for on a board of pegs too: what there is to see, and what happens as the last gear goes round', () => {
    // 1. Set up: a drum whose words were never written, on a board nobody has said anything about
    const drum = { ...find(village, 'drum-gears'), gears: 'a-new-board' }
    const { backwards: _, ...looks } = mistakeWords['drum-gears']!
    const somewhere = { ...village, parts: [drum], extras: [] }

    // 2. Do one thing: check it
    const found = checkMistakes(somewhere, { 'drum-gears': looks }, {})

    // 3. Check: both are missing, and it says so
    expect(found).toEqual([
      'Drum gears has nothing to see when it goes backwards',
      'Drum gears: nobody has said what happens when it goes backwards',
    ])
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

    // 2. Do one thing: read every line for each, but a postcard, which is only what they say about it afterwards
    const quiet = signs.flatMap(([showing, sign]) => Object.entries(mistakeWords).filter(([id, looks]) => !isFromAway(id) && looks[showing] && !sign.test(looks[showing])).map(([id]) => id))

    // 3. Check: they all squeak, rattle, or are tied up
    expect(quiet).toEqual([])
  })

  it('does not name a plastic, or say which would have been right', () => {
    // 1. Set up: every line that shows, and every clue about a fit
    const lines = [...Object.values(mistakeWords).flatMap(looks => Object.values(looks)), ...everyPart(village).flatMap(({ fitClue }) => fitClue ?? [])]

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
  it('points at one kind of fit for each of the forty-four, and it is the right one', () => {
    // 1. Set up: the seventeen repairs, the lens gear, four for side quests, seven at Much Rattling, two at Nether Creak, two at Great Wobbling, two more in your house, two for The Other Light, and seven from away
    const parts = everyPart(village).filter(({ fit }) => fit)

    // 2. Do one thing: read what each of them says
    const wrong = parts.filter(({ fit, fitClue }) => suitsFit(fitClue!).join() !== fit)

    // 3. Check: nobody could be told two things at once
    expect([parts.length, wrong.map(({ name }) => name)]).toEqual([44, []])
  })

  it('never points at a plastic the job is not for', () => {
    // 1. Set up: the same ones, read the way the check reads the other clue
    const parts = everyPart(village).filter(({ fit }) => fit)

    // 2. Do one thing: see which plastics their words suit
    const misleading = parts.filter(({ fitClue, plastic }) => suits(fitClue!).some(suited => suited !== plastic))

    // 3. Check: none of them muddles it
    expect(misleading.map(({ name }) => name)).toEqual([])
  })
})
