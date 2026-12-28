import type { GameId, Save, Won } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { checkGames } from '../src/check'
import { CLAW, DUCKS, OPENS_WITH } from '../src/games'
import { rooms } from '../src/places/rooms'
import { hookedOut, isMinded, toldAfter } from '../src/play/games'
import { labelFor, press } from '../src/play/press'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { talkTo } from '../src/play/talk'
import { allHeard } from '../src/rules/house'
import { village } from '../src/rules/village'
import { HAS_A_GO, KINDS, playThrough, roughWalks } from '../src/simulate'
import { afterAGo, bathOf, duckLines, gameOffers, gameTalk, mistakeLook, nobodySays, partWords, scenes, theySay } from '../src/story'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const RINGS = OPENS_WITH['hook-a-duck']
const FINGER = OPENS_WITH.claw
const WINS: Won[] = ['duck', 'egg', 'finish', 'card', 'nothing']
const onThePier = (changes: Partial<Save> = {}) => saveWith({ day: 20, minute: 12 * 60, open: everywhere, hasTicket: true, fitted: fitted('big-wheel-gear', RINGS, FINGER), seen: ['first-morning'], ...changes })
const machine = (part: string) => ({ thing: Object.values(rooms).flatMap(({ things }) => things).find(({ use }) => use.kind === 'part' && use.part === part)! })
const pressed = (save: Save, part: string) => press(village, save, machine(part), 0)
const said = (save: Save, part: string) => pressed(save, part).says.map(({ words }) => words)
const label = (save: Save, part: string) => labelFor(village, save, machine(part))
const goes = (won: Won, day = 20): Save['goes'] => ({ 'hook-a-duck': { day, tries: 1, won }, 'claw': { day, tries: 1, won } })

describe('the two machines on the pier', () => {
  it('say what they always said until you mend them', () => {
    // 1. Set up: a pier where nothing is mended, and one where they are both in your notebook
    const broken = onThePier({ fitted: fitted('big-wheel-gear') })
    const asked = { ...broken, asked: [RINGS, FINGER] }

    // 2. Do one thing: press A at each
    const [first, then] = [broken, asked].map(save => [RINGS, FINGER].map(part => pressed(save, part)))

    // 3. Check: what is wrong with it, and then something to measure. No game
    expect(first!.map(({ says }) => says[0]!.words)).toEqual([partWords[RINGS]!.broken, partWords[FINGER]!.broken])
    expect(then!.map(({ then: page }) => page)).toEqual([{ kind: 'measure', part: RINGS }, { kind: 'measure', part: FINGER }])
  })

  it('open a game once they are mended, one go a day each', () => {
    // 1. Set up: both mended, before today's go, after it, and the next morning
    const days = [onThePier(), onThePier({ goes: goes('egg') }), onThePier({ day: 21, goes: goes('egg') })]

    // 2. Do one thing: press A at each
    const pages = days.map(save => [RINGS, FINGER].map(part => pressed(save, part).then))
    const labels = days.map(save => [RINGS, FINGER].map(part => label(save, part)))

    // 3. Check: a page, something to read instead, and a page again
    const open = [{ kind: 'pond' }, { kind: 'claw' }]
    expect(pages).toEqual([open, [undefined, undefined], open])
    expect(labels).toEqual([['Hook a duck', 'Have a go on the claw'], ['Look at the ducks', 'Look at the claw'], ['Hook a duck', 'Have a go on the claw']])
  })

  it('have something to say for whatever came of today’s go, and not the same thing two days running', () => {
    // 1. Set up: every way a go can end, on two days
    const ends = WINS.map(won => [20, 21].map(day => onThePier({ day, goes: goes(won, day) })))

    // 2. Do one thing: press A at both, each day
    const words = ends.map(days => days.map(save => [said(save, RINGS), said(save, FINGER)].flat()))

    // 3. Check: twenty different things, each written for that ending
    expect(new Set(words.flat(2)).size).toBe(20)
    WINS.forEach((won, index) => words[index]!.forEach(([duck, claw]) => {
      expect(afterAGo['hook-a-duck'][won]).toContain(duck)
      expect(afterAGo.claw[won]).toContain(claw)
    }))
  })

  it('still say what is wrong with a finger that droops, and go on working while you make a better one', () => {
    // 1. Set up: a finger in the wrong plastic, before your go and after it. Then a finger in your notebook to do again
    const droopy = onThePier({ fitted: { [FINGER]: { day: 18, plastic: 'PLA', pieces: 1 } }, cracks: [{ part: FINGER, day: 24, since: 18 }] })
    const again = onThePier({ asked: [FINGER], found: [FINGER], measured: [FINGER] })

    // 2. Do one thing: press A at each, and once more with the new finger in your hand
    const [before, after] = [pressed(droopy, FINGER), pressed({ ...droopy, goes: goes('nothing') }, FINGER)]
    const better = pressed(again, FINGER).then
    const holding = label({ ...again, carrying: [{ part: FINGER, plastic: 'TPU' }] }, FINGER)

    // 3. Check: it says so first, both times, the game is on all the while, and fitting the new one comes before that
    expect([before, after].map(({ says }) => says[0]!.words)).toEqual([mistakeLook(FINGER, 'droops'), mistakeLook(FINGER, 'droops')])
    expect([before.then, after.then]).toEqual([{ kind: 'claw' }, undefined])
    expect(better).toEqual({ kind: 'claw' })
    expect(holding).toBe('Fit the finger')
  })

  it('are shut again when the wrong plastic has given way', () => {
    // 1. Set up: a finger that cracked, so Mr Cole has asked again
    const save = onThePier({ asked: [FINGER], measured: [FINGER], fitted: { [FINGER]: { day: 10, plastic: 'PLA', pieces: 1 } } })

    // 2. Do one thing: press A at the claw
    const { then, says } = pressed(save, FINGER)

    // 3. Check: no game, and what there is to print
    expect(then).toBeUndefined()
    expect(says[0]!.words).toBe(partWords[FINGER]!.measured)
    expect(label(save, FINGER)).toBe('Look at the claw')
  })

  it('never keep you out of bed: a free go is nothing to get up for', () => {
    // 1. Set up: a village where everything is mended, every scene has played, every side quest is over and whatever went in the house has been heard, with today's goes waiting and without
    const nothingOn: Partial<Save> = { fitted: fitted(...village.parts.map(({ id }) => id)), seen: [...scenes.map(({ id }) => id), ...allHeard(village)], quests: questsOver }
    const saves = [onThePier({ ...nothingOn, day: 22 }), onThePier({ ...nothingOn, day: 22, goes: goes('duck', 22) })]

    // 2. Do one thing: see how long the bed says you can sleep in
    const until = saves.map(save => sleepsInUntil(village, save))

    // 3. Check: as long either way
    expect(until[0]).toBeGreaterThan(22)
    expect(until[0]).toBe(until[1])
  })
})

describe('the two who run them', () => {
  /** Everything one of them says over a day. */
  const over = (who: 'Olwen' | 'Mr Cole', changes: Partial<Save>) => {
    const save = onThePier({ lastFitted: { 'Olwen': 20, 'Mr Cole': 20 }, ...changes })
    return new Set(Array.from({ length: 90 }, (_, turn) => talkTo(village, { ...save, minute: 9 * 60 + turn * 7 }, who).says[0]!.words))
  }

  it.each([['Olwen', 'hook-a-duck'], ['Mr Cole', 'claw']] as const)('%s has something to say about every way a go can end', (who, game: GameId) => {
    // 1. Set up: today's go, not had yet and ending each way there is
    const days: Save['goes'][] = [{}, ...WINS.map(won => ({ [game]: { day: 20, tries: 1, won } }))]

    // 2. Do one thing: talk all day, each time
    const heard = days.map(day => [...gameOffers[who], ...gameTalk[who]].filter(({ says }) => over(who, { goes: day }).has(says)).map(({ says }) => says))

    // 3. Check: one thing each time that belongs to that day and to no other
    expect(heard.map(({ length }) => length)).toEqual(days.map(() => 1))
    expect(new Set(heard.flat()).size).toBe(days.length)
  })

  it('do not go on about a go you have not had: the news comes first, and that is only now and then', () => {
    // 1. Set up: the light is lit, and there is a free go waiting on each game
    const lens = village.parts.find(({ id }) => id === 'lens-gear')!
    const save = onThePier({ day: 60, lastFitted: { 'Olwen': 60, 'Mr Cole': 60 }, seen: scenes.map(({ id }) => id), fitted: { ...onThePier().fitted, 'lens-gear': { day: 48, plastic: lens.plastic, pieces: lens.pieces! } } })

    // 2. Do one thing: talk to each of them ninety times over a day
    const talk = (['Olwen', 'Mr Cole'] as const).map(who => Array.from({ length: 90 }, (_, turn) => talkTo(village, { ...save, minute: 9 * 60 + turn * 7 }, who).says[0]!.words))

    // 3. Check: they do mention it, and not one time in five
    const waiting = [gameOffers.Olwen, gameOffers['Mr Cole']].map(([offer]) => offer!.says)
    const times = talk.map((words, index) => words.filter(line => line === waiting[index]).length)
    expect(Math.min(...times)).toBeGreaterThan(0)
    expect(Math.max(...times)).toBeLessThan(18)
  })

  it('have something for a slip that was the finger’s fault, and for somebody with all nine ducks', () => {
    // 1. Set up: a finger with a bit sticking out that dropped it, and a full bath
    const slipped = { goes: goes('nothing'), fitted: { [FINGER]: { day: 12, plastic: 'TPU', pieces: 1, mistake: 'sticks-out' } } } satisfies Partial<Save>
    const finds = Object.fromEntries(DUCKS.map(({ id }) => [id, 1]))

    // 2. Do one thing: talk to him, and to her
    const [cole, olwen] = [over('Mr Cole', slipped), over('Olwen', { finds })]

    // 3. Check: he says a neat one would hold, and she says there are none left
    expect([...cole].some(words => words.includes('A neat one would hold on'))).toBe(true)
    expect([...olwen].some(words => words.startsWith('You’ve got all nine!'))).toBe(true)
  })

  it('are there to see how you get on, but for the night they all went home on the last tram', () => {
    // 1. Set up: an ordinary noon, and late on the night of the light
    const lens = village.parts.find(({ id }) => id === 'lens-gear')!
    const theNight = onThePier({ minute: 23 * 60, seen: scenes.map(({ id }) => id), fitted: { ...onThePier().fitted, 'lens-gear': { day: 20, plastic: lens.plastic, pieces: lens.pieces! } } })

    // 2. Do one thing: look for whoever runs each game
    const minded = [onThePier(), theNight].map(save => [isMinded(village, save, 'hook-a-duck'), isMinded(village, save, 'claw')])

    // 3. Check: both, and then only Mr Cole, who would not know what to do at home
    expect(minded).toEqual([[true, true], [false, true]])
  })

  it('tell you who the duck is and what they think of it as you turn away, and nothing half way through a go', () => {
    // 1. Set up: a duck won, all three tries gone, and only one of them gone. Then the same duck before Olwen comes to work on the pier
    const [won, lost] = [onThePier({ goes: goes('duck') }), onThePier({ goes: goes('nothing') })]
    const half = onThePier({ goes: { 'hook-a-duck': { day: 20, tries: 1 } } })
    const alone = { ...won, fitted: fitted(RINGS, FINGER) }
    const swan = { kind: 'duck', duck: 'duck-swan' } as const

    // 2. Do one thing: turn away from the water each time
    const heard = [toldAfter(village, won, 'hook-a-duck', swan), toldAfter(village, lost, 'hook-a-duck', null), toldAfter(village, half, 'hook-a-duck', null), toldAfter(village, alone, 'hook-a-duck', swan)]

    // 3. Check: the duck and then Olwen, Olwen by herself, nobody, and the duck with something to read
    expect(isMinded(village, alone, 'hook-a-duck')).toBe(false)
    expect(heard.map(({ says }) => says.map(({ who, words }) => [who, words]))).toEqual([
      [[null, duckLines['duck-swan']], ['Olwen', theySay['hook-a-duck'].duck[20 % 3]]],
      [['Olwen', theySay['hook-a-duck'].nothing[20 % 3]]],
      [],
      [[null, duckLines['duck-swan']], [null, nobodySays['hook-a-duck'].won]],
    ])
  })
})

describe('what is said the moment you turn away', () => {
  it('is not what was said yesterday or the day before, however the go ended', () => {
    // 1. Set up: three days running, each game ending the same way every time
    const days = [20, 21, 22]
    const ends = (['hook-a-duck', 'claw'] as const).flatMap(game => WINS.map(won => days.map(day => ({ game, save: onThePier({ day, goes: goes(won, day) }) }))))

    // 2. Do one thing: turn away each time
    const heard = ends.map(three => three.map(({ game, save }) => toldAfter(village, save, game, null).says[0]!.words))

    // 3. Check: three different things, for all ten ways it can end
    expect(heard.map(words => new Set(words).size)).toEqual(ends.map(() => 3))
  })
})

describe('the ducks on your bath', () => {
  const BATH = 'shower-bracket'

  it('are something to look at once there is one, by name, turn about', () => {
    // 1. Set up: a mended shower with no ducks, one, two and nine
    const withDucks = (count: number, day = 20) => onThePier({ day, fitted: fitted(BATH), finds: Object.fromEntries(DUCKS.slice(0, count).map(({ id }) => [id, 1])) })

    // 2. Do one thing: look at the bath
    const [none, one, ...two] = [withDucks(0), withDucks(1), withDucks(2), withDucks(2, 21)].map(save => said(save, BATH))
    const all = said(withDucks(9), BATH)

    // 3. Check: the shower as it was, then a duck, then each of the two in turn, and nine
    expect(none).toEqual([partWords[BATH]!.mended])
    expect(one).toEqual([bathOf.one, duckLines['duck-margaret']])
    expect(two.map(([, line]) => line).sort()).toEqual([duckLines['duck-admiral'], duckLines['duck-margaret']].sort())
    expect(all[0]).toBe(bathOf.all)
    expect(label(withDucks(1), BATH)).toBe('Look at your ducks')
  })

  it('do not hide what is wrong with the bracket over them', () => {
    // 1. Set up: a duck, under a bracket in the wrong plastic that has begun to droop
    const save = onThePier({ fitted: { [BATH]: { day: 18, plastic: 'PLA', pieces: 1 } }, cracks: [{ part: BATH, day: 24, since: 18 }], finds: { 'duck-swan': 1 } })

    // 2. Do one thing: look at it
    const words = said(save, BATH)

    // 3. Check: the duck, and then the bracket
    expect(words).toEqual([bathOf.one, duckLines['duck-swan'], mistakeLook(BATH, 'droops')])
  })

  it('wait their turn while the shower wants seeing to', () => {
    // 1. Set up: a duck, and a shower bracket that has split
    const save = onThePier({ fitted: { [BATH]: { day: 1, plastic: 'PLA', pieces: 1 } }, asked: [BATH], measured: [BATH], finds: { 'duck-swan': 1 } })

    // 2. Do one thing: look at it
    const words = said(save, BATH)

    // 3. Check: what to print, as ever
    expect(words).toEqual([partWords[BATH]!.measured])
  })
})

describe('checking the pier’s games', () => {
  it('finds nothing wrong with them, and says so in plain words when there is', () => {
    // 1. Set up: a case with two things too close, one off the end, a finger that could never win, and two ducks with one name
    const claw = { ...CLAW, spots: [[2, 0], [4, 0], [40, 0]] as [number, number][], edgeSlips: 90 }
    const ducks = [{ id: 'duck-one', name: 'Margaret' }, { id: 'two', name: 'Margaret' }]

    // 2. Do one thing: check the real ones, and those
    const [real, wrong] = [checkGames(village), checkGames(village, claw, ducks)]

    // 3. Check: an empty list, and a line for each
    expect(real).toEqual([])
    expect(wrong).toEqual([
      'Margaret is kept with everything you find, so the id has to start with “duck-”',
      'Two ducks are called Margaret',
      'Nothing can be got at 40 along and 0 back in the claw’s case',
      'The claw could close on two things at once, at 2 and 4 along and 0 back',
      'There are 3 spots in the claw’s case, and up to 6 things to put on them',
      'There is something in the claw’s case that the worst finger can never win',
    ])
  })
})

describe('somebody who never misses a go', () => {
  it('fills their bath, and is not a day later to the light than somebody who never has one', () => {
    // 1. Set up: the same village, with and without
    const walk = roughWalks(village)

    // 2. Do one thing: play it to the end both ways
    const [plain, plays] = [KINDS[0]!, HAS_A_GO].map(kind => playThrough(village, walk, kind, 3))

    // 3. Check: both finish on the same day, and one of them has six ducks or more and something to print in
    expect([plain!.finished, plays!.finished]).toEqual([true, true])
    expect(plays!.save.day).toBeLessThanOrEqual(plain!.save.day)
    expect(Object.keys(plays!.save.finds).length).toBeGreaterThanOrEqual(6)
    expect(Object.keys(plain!.save.finds)).toEqual([])
    expect(Object.values(plays!.save.finishes).reduce((sum, prints) => sum + prints)).toBeGreaterThan(5)
  })

  it('has nothing to show for a hook with no duck on it but one try fewer', () => {
    // 1. Set up: a hook that came up empty
    const save = onThePier()

    // 2. Do one thing: tell the village
    const after = hookedOut(village, save, { ducks: [], caught: null })

    // 3. Check: one try gone, and nothing said over the page
    expect(after).toEqual({ save: { ...save, goes: { 'hook-a-duck': { day: 20, tries: 1 } } }, says: [] })
  })
})
