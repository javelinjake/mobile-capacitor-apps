import type { Pulls } from '../src/games/apart'
import { describe, expect, it } from 'vitest'
import { checkApart } from '../src/check/apart'
import { FAILED, heldBy, inSight, isFree, isInBits, pickFrom, pull, saidOfPull, stillOn, takeFirst, thingCalled, THINGS } from '../src/games/apart'
import { createDice } from '../src/rules/dice'

const called = (id: string) => thingCalled(id)!
/** Pulls at these one after another. */
const after = (id: string, ...pieces: string[]): Pulls => pieces.reduce<Pulls>((pulls, piece) => pull(called(id), pulls, piece), [])
const names = (pieces: readonly { id: string }[]) => pieces.map(({ id }) => id)

describe('taking a thing apart', () => {
  it('never lets anything come off while something is on top of it', () => {
    // 1. Set up: a whole toaster, with a sticker and a screw on its cover
    const toaster = called('toaster')

    // 2. Do one thing: pull at the cover, and at the toast under it
    const pulled = [pull(toaster, [], 'cover'), pull(toaster, [], 'toast')]

    // 3. Check: nothing has moved, and it says what is on the cover
    expect(pulled).toEqual([[], []])
    expect(names(heldBy(toaster, [], 'cover'))).toEqual(['sticker', 'screw-left', 'screw-right'])
  })

  it.each(THINGS.map(({ id }) => id))('can be finished, in whatever order you go at it: %s', (id) => {
    // 1. Set up: forty people, who each take off anything that will come
    const thing = called(id)
    const dice = createDice({ seed: 1, day: 1 }, id)

    // 2. Do one thing: let them all get on with it
    const ends = Array.from({ length: 40 }, () => {
      let pulls: Pulls = []
      while (!isInBits(thing, pulls))
        pulls = pull(thing, pulls, dice.pick(inSight(thing, pulls).filter(piece => isFree(thing, pulls, piece.id))).id)
      return pulls
    })

    // 3. Check: everybody has the lot laid out, and the bit that failed is free
    expect(ends.map(pulls => stillOn(thing, pulls))).toEqual(ends.map(() => []))
    expect(ends.every(pulls => isFree(thing, pulls, FAILED))).toBe(true)
  })

  it('never talks about “the other one” when it could be the first you take off', () => {
    // 1. Set up: everything that can come off while its twin is still on, which is all of them as far as the words can tell
    const lines = THINGS.flatMap(({ pieces }) => pieces.flatMap(({ says }) => says))

    // 2. Do one thing: look for words that only make sense second
    const second = lines.filter(line => /^(?:And )?(?:the other|another)/i.test(line))

    // 3. Check: there are none
    expect(second).toEqual([])
  })

  it('takes a thing off once, however fast you tap', () => {
    // 1. Set up: a toaster with its sticker off
    const toaster = called('toaster')
    const pulls = after('toaster', 'sticker')

    // 2. Do one thing: pull at the sticker again, and at something it has not got
    const again = [pull(toaster, pulls, 'sticker'), pull(toaster, pulls, 'spoon')]

    // 3. Check: the very same list, both times
    expect(again[0]).toBe(pulls)
    expect(again[1]).toBe(pulls)
  })

  it('winks at something that would come off now, however deep the thing you pulled is', () => {
    // 1. Set up: a whole toaster. One of its screws is under the sticker
    const toaster = called('toaster')

    // 2. Do one thing: pull at the cover, at the hidden screw, and at the bit in the middle
    const winks = ['cover', 'screw-right', FAILED].map(id => names(takeFirst(toaster, [], id)))

    // 3. Check: never the hidden screw itself, only the sticker on it
    expect(winks).toEqual([['sticker', 'screw-left'], ['sticker'], ['sticker', 'screw-left', 'tray']])
  })

  it('never shows you what is hidden, until what was hiding it is off', () => {
    // 1. Set up: a toaster, before and after its sticker comes off
    const toaster = called('toaster')

    // 2. Do one thing: look at both
    const [before, then] = [[], after('toaster', 'sticker')].map(pulls => names(inSight(toaster, pulls)))

    // 3. Check: there is a screw there now, and there was no sign of it
    expect([before!.includes('screw-right'), then!.includes('screw-right')]).toEqual([false, true])
  })
})

describe('the odd ones', () => {
  it('lets a panel half way off, and shows you the clip behind it', () => {
    // 1. Set up: a desk lamp with its one screw out
    const lamp = called('desk-lamp')
    const loose = after('desk-lamp', 'screw')

    // 2. Do one thing: pull at the plate twice, and then once more with the clip off
    const half = pull(lamp, loose, 'plate')
    const again = pull(lamp, half, 'plate')
    const off = pull(lamp, pull(lamp, half, 'clip'), 'plate')

    // 3. Check: half way is as far as it goes until the clip is off, which could not be seen before
    expect([names(inSight(lamp, loose)).includes('clip'), names(inSight(lamp, half)).includes('clip')]).toEqual([false, true])
    expect(again).toBe(half)
    expect(names(stillOn(lamp, off))).not.toContain('plate')
  })

  it('will not turn the nut until you have found the spanner', () => {
    // 1. Set up: a toy train
    const train = called('toy-train')

    // 2. Do one thing: try the nut first, and then with the coal and the spanner out of the way
    const tries = [after('toy-train', 'nut'), after('toy-train', 'coal', 'spanner', 'nut')]

    // 3. Check: only the second one worked
    expect(tries).toEqual([[], ['coal', 'spanner', 'nut']])
    expect(names(heldBy(train, [], 'nut'))).toEqual(['spanner'])
  })

  it('has the bee sit on the other screw, and then go', () => {
    // 1. Set up: a radio with a real bee on its left screw
    const radio = called('bee-radio')

    // 2. Do one thing: ask it to move, and ask again
    const [first, second] = [after('bee-radio', 'bee'), after('bee-radio', 'bee', 'bee')]

    // 3. Check: it was on one, then on the other, then on neither
    const sat = [[], first, second].map(pulls => ['screw-left', 'screw-right'].filter(id => names(heldBy(radio, pulls!, id)).includes('bee')))
    expect(sat).toEqual([['screw-left'], ['screw-right'], []])
  })

  it('turns a left-handed screw tighter before it turns it out', () => {
    // 1. Set up: a reading light
    const light = called('reading-light')

    // 2. Do one thing: turn its screw twice
    const said = [saidOfPull(light, [], 'screw'), saidOfPull(light, after('reading-light', 'screw'), 'screw')]

    // 3. Check: the first turn did it up, and said so
    expect(said[0]).toContain('tighter')
    expect(names(stillOn(light, after('reading-light', 'screw')))).toContain('screw')
    expect(names(stillOn(light, after('reading-light', 'screw', 'screw')))).not.toContain('screw')
  })

  it('brings both beaters out when you pull one', () => {
    // 1. Set up: a whisk
    const whisk = called('electric-whisk')

    // 2. Do one thing: pull either of them
    const left = [after('electric-whisk', 'beater-left'), after('electric-whisk', 'beater-right')].map(pulls => names(stillOn(whisk, pulls)))

    // 3. Check: neither is in it any more
    expect(left[0]).toEqual(left[1])
    expect(left[0]!.some(id => id.startsWith('beater'))).toBe(false)
  })
})

describe('what went wrong with it', () => {
  it('is one of three pictures, with the right one always among them, and the same three however often you look', () => {
    // 1. Set up: fifty villages
    const seeds = Array.from({ length: 50 }, (_, seed) => seed)

    // 2. Do one thing: ask each what to choose from, for all twelve, twice over
    const [once, twice] = [1, 2].map(() => seeds.flatMap(seed => THINGS.map(thing => pickFrom({ seed }, thing))))

    // 3. Check: three each, the right one in every three, and nothing changes
    expect(once!.every((picks, index) => new Set(picks).size === 3 && picks.includes(THINGS[index % THINGS.length]!.failed.how))).toBe(true)
    expect(once).toEqual(twice)
  })
})

describe('the check of what is off the kerb', () => {
  it('has nothing to say about the twelve there are', () => {
    // 1. Set up: all of them
    expect(THINGS).toHaveLength(12)

    // 2. Do one thing: check them
    const problems = checkApart()

    // 3. Check: not a word
    expect(problems).toEqual([])
  })

  it('finds one that cannot be finished, one that shares a trick, and one with nothing over the bit that failed', () => {
    // 1. Set up: a toaster whose cover and tray wait for each other, one the same as another, and one with the bit in plain sight
    const toaster = called('toaster')
    const knotted = toaster.pieces.map(piece => piece.id === 'cover' ? { ...piece, needs: [['tray']], stuck: 'No.' } : piece.id === 'tray' ? { ...piece, needs: [['cover']], stuck: 'No.' } : piece)
    const lamp = called('desk-lamp')

    // 2. Do one thing: check each
    const [knot, same, plain] = [
      [{ ...toaster, pieces: knotted }],
      [toaster, { ...lamp, trick: toaster.trick }],
      [{ ...toaster, failed: { ...toaster.failed, at: [0, 74, 10, 6] as const } }],
    ].map(things => checkApart(things))

    // 3. Check: each is told on, by name
    expect(knot).toEqual([expect.stringContaining('toaster cannot be taken to bits after')])
    expect(same).toEqual([`Two things off the kerb have the same trick: ${toaster.trick}`])
    expect(plain).toEqual(['toaster: nothing covers the bit that failed'])
  })

  it('finds one with a pair where one is torn off from under something, and one that has nothing to say half way', () => {
    // 1. Set up: a whisk with its bottom beater under a screw, and a lamp whose plate only has words for coming right off
    const [whisk, lamp] = [called('electric-whisk'), called('desk-lamp')]
    const under = [whisk.pieces.find(({ id }) => id === 'screw-top')!].map(screw => ({ ...screw, at: [10, 48, 12, 12] as const }))
    const torn = { ...whisk, pieces: [...under, ...whisk.pieces.filter(({ id }) => id !== 'screw-top')] }
    const quiet = { ...lamp, pieces: lamp.pieces.map(piece => piece.id === 'plate' ? { ...piece, says: piece.says.slice(1) } : piece) }

    // 2. Do one thing: check them
    const problems = [torn, quiet].map(thing => checkApart([thing]))

    // 3. Check: both are told on, by name
    expect(problems[0]).toEqual(['electric-whisk: beater-left brings beater-right with it, when beater-right could not come off by itself'])
    expect(problems[1]).toContain('desk-lamp: plate has not got one thing to say for every pull')
  })

  it('finds too few layers, a stranger, a piece that never says why, one off the edge, and two breaks the same running', () => {
    // 1. Set up: a toaster with each of those things wrong with it, one at a time
    const toaster = called('toaster')
    const change = (piece: string, to: object) => ({ ...toaster, pieces: toaster.pieces.map(one => one.id === piece ? { ...one, ...to } : one) })
    const wrong = [
      [{ ...toaster, pieces: toaster.pieces.slice(3) }],
      [change('cover', { needs: [['spoon']], stuck: 'No.' })],
      [change('cover', { needs: [['tray']] })],
      [change('tray', { at: [40, 52, 72, 18] })],
      [toaster, { ...called('bread-bin'), trick: 'another' }],
    ]

    // 2. Do one thing: check them all
    const problems = wrong.map(things => checkApart(things))

    // 3. Check: each has one thing wrong with it, and it is the right one
    expect(problems).toEqual([
      ['toaster has 4 layers, and it should be 5 to 9'],
      ['toaster waits for spoon, which is not on it'],
      ['toaster: cover never says what keeps it'],
      ['toaster: tray is off the edge of the picture'],
      ['toaster and bread-bin failed in the same way, one after the other'],
    ])
  })
})
