import { describe, expect, it } from 'vitest'
import { bearWords, bigDaySoFar, cushionWords, feteGame, hooplaWords } from '../src'
import { everywhere, saveWith } from './save-with'

const { ACROSS, aimed, bearFor, cushionFor, eyeFor, GOES, HARDEST, hooplaFor, howItWent, inRings, isNearest, isStall, LONGEST, missedBy, namesLeft, nearestOf, nextStall, RING, rosettesOf, SHORTEST, slid, STALLS, STEADY, STEP, swayAt, throwFor, throwRing } = feteGame

const FETE = 20
/** The Fete in a hundred villages, this year and next. */
const fetes = Array.from({ length: 100 }, (_, seed) => [FETE, FETE + 84].map(day => ({ seed: seed + 1, day }))).flat()
const spread = (values: readonly number[]) => [Math.min(...values), Math.max(...values)]

describe('guess the length', () => {
  it('is won by anybody who counts it in rings, to the nearest quarter', () => {
    // 1. Set up: what is on the cushion in two hundred fetes
    const cushions = fetes.map(cushionFor)

    // 2. Do one thing: say how many rings long each of them looks, in millimetres
    const guesses = cushions.map(cushion => ({ cushion, says: inRings(cushion.long) * RING }))

    // 3. Check: that is nearer than anybody else every time, and never off the end of the slider
    expect(guesses.filter(({ cushion, says }) => !isNearest(cushion, says))).toEqual([])
    expect(guesses.filter(({ says }) => says < SHORTEST || says > LONGEST)).toEqual([])
  })

  it('is yours when you were as near as the nearest of them, and not when you were a step further off', () => {
    // 1. Set up: what is on the cushion in two hundred fetes, and how far off the nearest of the five was
    const cushions = fetes.map(cushionFor).map(cushion => ({ cushion, off: Math.abs(nearestOf(cushion).says - cushion.long) }))

    // 2. Do one thing: be exactly as far off, and then a step more
    const [asNear, further] = [0, STEP].map(more => cushions.map(({ cushion, off }) => isNearest(cushion, cushion.long + off + more)))

    // 3. Check: the first is always a rosette, and the second never is
    expect(asNear!.every(isYours => isYours)).toBe(true)
    expect(further!.some(isYours => isYours)).toBe(false)
  })

  it('has five people who have said already, none of them right, and something else on the cushion next year', () => {
    // 1. Set up: this year’s and next year’s, for each village
    const pairs = fetes.filter(({ day }) => day === FETE).map(fete => [cushionFor(fete), cushionFor({ ...fete, day: FETE + 84 })] as const)

    // 2. Do one thing: see who is nearest in each
    const nearest = pairs.flat().map(cushion => Math.abs(nearestOf(cushion).says - cushion.long))

    // 3. Check: there is always room to beat them, and never the same thing twice running
    expect(Math.min(...nearest)).toBeGreaterThanOrEqual(20)
    expect(pairs.flat().every(({ guesses }) => new Set(guesses.map(({ who }) => who)).size === 5)).toBe(true)
    expect(pairs.filter(([first, second]) => first.thing === second.thing)).toEqual([])
    expect(pairs.flat().flatMap(({ guesses }) => guesses).every(({ says }) => says >= SHORTEST && says <= LONGEST)).toBe(true)
  })

  it('gives an eye for it to somebody who has measured a lot of things, and a better one the more they have', () => {
    // 1. Set up: somebody who has measured four things, five, and sixty
    const measured = (count: number) => Array.from({ length: count }, (_, index) => `part-${index}`)

    // 2. Do one thing: ask each of them where they would look
    const eyes = fetes.map((fete) => {
      const cushion = cushionFor(fete)
      return { cushion, few: eyeFor({ ...fete, measured: measured(4) }, cushion), some: eyeFor({ ...fete, measured: measured(5) }, cushion)!, lots: eyeFor({ ...fete, measured: measured(60) }, cushion)! }
    })

    // 3. Check: nothing for a beginner, the right place for the rest, and a much smaller one after sixty
    expect(eyes.every(({ few }) => few === null)).toBe(true)
    for (const { cushion: { long }, some, lots } of eyes) {
      expect([some, lots].every(({ from, to }) => from <= long && long <= to && from >= SHORTEST && to <= LONGEST)).toBe(true)
      expect(lots.to - lots.from).toBeLessThan((some.to - some.from) / 2)
    }
  })

  it('stops at both ends of the slider', () => {
    // 1. Set up: one step from either end
    const ends = [slid(SHORTEST, 1), slid(LONGEST, -1)]

    // 2. Do one thing: go a long way past them
    const past = [slid(ends[0]!, -9), slid(ends[1]!, 9)]

    // 3. Check: no further than there is
    expect(past).toEqual([SHORTEST, LONGEST])
  })
})

describe('hoopla', () => {
  it('has a throw for every peg, wind and all, for somebody who leans in and thinks', () => {
    // 1. Set up: the pegs at two hundred fetes
    const games = fetes.map(hooplaFor)

    // 2. Do one thing: throw a steady ring at each peg, allowing for the wind
    const thrown = games.flatMap(game => game.pegs.map((_, peg) => ({ peg, aim: throwFor(game, peg), landed: throwRing(game, throwFor(game, peg), STEADY, []) })))

    // 3. Check: over it goes, every one, and never a throw you cannot make
    expect(thrown.filter(({ peg, landed }) => landed.peg !== peg)).toEqual([])
    expect(spread(thrown.map(({ aim }) => aim.left))[0]).toBeGreaterThanOrEqual(-ACROSS)
    expect(spread(thrown.map(({ aim }) => aim.left))[1]).toBeLessThanOrEqual(ACROSS)
    expect(spread(thrown.map(({ aim }) => aim.hard))[1]).toBeLessThanOrEqual(HARDEST)
    expect(games[0]!.pegs.length).toBeGreaterThan(GOES)
  })

  it('has a wind that takes a ring one step from the near pegs, and two from the far one, as Wren says', () => {
    // 1. Set up: two hundred fetes, with the wind one way or the other
    const games = fetes.map(hooplaFor)
    const blown = (game: feteGame.Hoopla, peg: feteGame.Peg) => (throwRing(game, { left: peg.across, hard: peg.along }, STEADY, []).across - peg.across) * game.wind

    // 2. Do one thing: throw straight at the nearest peg, and at the furthest
    const steps = games.map(game => [game.pegs[0]!, game.pegs.at(-1)!].map(peg => blown(game, peg)).join())

    // 3. Check: one and two, the way the flag blows, which is both ways in the end
    expect(new Set(steps)).toEqual(new Set(['1,2']))
    expect(new Set(games.map(({ wind }) => wind)).size).toBe(2)
  })

  it('says which way a miss went, which is the way to put it right', () => {
    // 1. Set up: a throw that would go over the first peg, and the same one step out four ways
    const game = hooplaFor({ seed: 3, day: FETE })
    const good = throwFor(game, 0)
    const wrong = [{ left: -1 }, { left: 1 }, { hard: 1 }].map(by => aimed(good, by))

    // 2. Do one thing: throw each of them, with nothing else in the way
    const alone = { ...game, pegs: [game.pegs[0]!] }
    const said = wrong.map(aim => missedBy(alone, throwRing(alone, aim, STEADY, [])))

    // 3. Check: left, right and too hard, and short when it falls short
    expect(said).toEqual(['left', 'right', 'long'])
    expect(missedBy(alone, { across: game.pegs[0]!.across, along: game.pegs[0]!.along - 1, peg: null, nearest: 0 })).toBe('short')
  })

  it('has a hand that sways, and comes back to the middle twice every time round', () => {
    // 1. Set up: one whole time round, in a hundred steps
    const { pegs, wind } = hooplaFor({ seed: 3, day: FETE })
    const good = throwFor({ pegs, wind }, 0)
    const moments = Array.from({ length: 100 }, (_, index) => swayAt(index * 0.036))

    // 2. Do one thing: throw at each moment
    const over = moments.filter(sway => throwRing({ pegs, wind }, good, sway, []).peg === 0)

    // 3. Check: some of them go over and most of them do not, so there is something in it
    expect(over.length).toBeGreaterThan(8)
    expect(over.length).toBeLessThan(60)
    expect(Math.hypot(swayAt(0).across, swayAt(0).along)).toBe(0)
  })

  it('does not let you win the same peg twice', () => {
    // 1. Set up: the first peg has gone home with you
    const game = hooplaFor({ seed: 3, day: FETE })

    // 2. Do one thing: throw at it again
    const landed = throwRing(game, throwFor(game, 0), STEADY, [0])

    // 3. Check: there is nothing there
    expect(landed.peg).toBeNull()
  })
})

describe('name the bear', () => {
  it('has three clues that leave one name, and needs all three of them', () => {
    // 1. Set up: two hundred bears
    const bears = fetes.map(bearFor)

    // 2. Do one thing: cross out every name that does not fit, with all three clues, and with one of them forgotten
    const left = bears.map(({ names, clues }) => ({ all: namesLeft(names, clues), two: clues.map(clue => namesLeft(names, clues.filter(one => one !== clue)).length) }))

    // 3. Check: only the right one is left, and any two of them leave more than one
    expect(left.map(({ all }) => all)).toEqual(bears.map(({ right }) => [right]))
    expect(left.flatMap(({ two }) => two).every(count => count > 1)).toBe(true)
  })

  it('has another name every year, for as long as there are names', () => {
    // 1. Set up: thirty villages, for ten years each
    const villages = Array.from({ length: 30 }, (_, seed) => Array.from({ length: 10 }, (_, year) => bearFor({ seed, day: FETE + 84 * year }).right))

    // 2. Do one thing: count the different names in each
    const names = villages.map(years => new Set(years).size)

    // 3. Check: ten, and they do not all begin with the same one
    expect(new Set(names)).toEqual(new Set([10]))
    expect(new Set(villages.map(([first]) => first)).size).toBeGreaterThan(8)
  })

  it('has nine names, and somebody else has picked whichever you pick', () => {
    // 1. Set up: every name there might be
    const bears = fetes.map(bearFor)

    // 2. Do one thing: look for whoever else picked each of them, and for what the bear makes of it
    const nobody = bears.flatMap(({ names, alsoPicked }) => names.filter(name => !alsoPicked[name] || !bearWords.also[alsoPicked[name]] || !bearWords.tries[name]))

    // 3. Check: there is always somebody, with something to say
    expect(bears.every(({ names }) => new Set(names).size === 9)).toBe(true)
    expect(nobody).toEqual([])
  })
})

describe('the three stalls together', () => {
  it('remember what you won at each, in any order, until the last of them is done', () => {
    // 1. Set up: a win at the bear and a loss at the hoopla
    const save = saveWith({ day: FETE, minute: 14 * 60, open: everywhere })
    const how = howItWent({ bear: 'won', hoopla: 'lost' })

    // 2. Do one thing: write it down, and read it back
    const after = rosettesOf(bigDaySoFar(save, 'fete', how))

    // 3. Check: one rosette, the same two stalls, and the one left to do is the cushion
    expect(how.went).toBe('one')
    expect(after).toEqual({ bear: 'won', hoopla: 'lost' })
    expect([nextStall(after), nextStall(after, 'bear'), nextStall({}, 'hoopla')]).toEqual(['length', 'length', 'hoopla'])
    expect(nextStall({ length: 'won', hoopla: 'lost', bear: 'won' })).toBeNull()
  })

  it('go four ways, by how many rosettes there are, and last year’s are not this year’s', () => {
    // 1. Set up: from none to all three, and a save with last year’s in it
    const ways = [0, 1, 2, 3].map(won => Object.fromEntries(STALLS.map((stall, index) => [stall, index < won ? 'won' : 'lost'])))
    const nextYear = saveWith({ day: FETE + 84, bigDays: { fete: { year: 1, went: 'three', answer: 'length won, hoopla won, bear won' } } })

    // 2. Do one thing: say how each went, and ask what you have so far this year
    const went = ways.map(way => howItWent(way).went)

    // 3. Check: one name for each, and nothing yet
    expect(went).toEqual(['none', 'one', 'two', 'three'])
    expect(rosettesOf(nextYear)).toEqual({})
    expect([isStall('bear'), isStall('cakes'), isStall(undefined)]).toEqual([true, false, false])
  })

  it('have words for every thing, every prize and every way to miss', () => {
    // 1. Set up: everything that could turn up in two hundred fetes
    const things = [...new Set(fetes.map(fete => cushionFor(fete).thing))]
    const prizes = [...new Set(fetes.flatMap(fete => hooplaFor(fete).pegs.map(({ prize }) => prize)))]

    // 2. Do one thing: look each of them up
    const silent = [...things.filter(thing => !cushionWords.things[thing]), ...prizes.filter(prize => !hooplaWords.prizes[prize])]

    // 3. Check: none is missing, and there are plenty of both
    expect(silent).toEqual([])
    expect([things.length, prizes.length]).toEqual([8, 10])
  })
})
