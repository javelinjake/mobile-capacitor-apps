import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { aboutWhat, ANOTHER_GO, AWAY_JOBS, awayLetter, awayPlaces, awayWords, BEDTIME, decodeSave, find, isAfterTheLight, isMonday, letterRead, LETTERS_IN_A_LAP, letterWords, matLabel, mendedAway, nextFor, postcardsUp, postcardWall, postcardWords, sleep, unread, village, whatHappened } from '../src'
import { fitMistakes } from '../src/bench/fit'
import { checkAway } from '../src/check/away'
import { inEnvelopes, makeIt, nextMorning, playAway, pressCounter, pressMat, seeToTheMat } from './away-player'
import { afterTheLight } from './other-light-player'
import { afterwards, everywhere, fitted, lightAnswered, saveWith } from './save-with'

/** The Other Light is over as well, so that the mat has nothing on it but what comes from away. */
function quiet(mornings = 1, changes: Partial<Save> = {}, litOn = 50): Save {
  const save = afterTheLight(litOn, mornings, { seen: ['another-light', 'answering', 'by-heart', 'meeting-merrin'], flashes: lightAnswered, ...changes })
  return { ...save, fitted: { ...save.fitted, ...fitted(...afterwards) }, letters: [{ id: 'chapter:other-light', day: litOn + 1, isRead: true }, ...changes.letters ?? []] }
}
const kinds = (save: Save, kind: string) => save.letters.filter(({ id }) => aboutWhat(id).kind === kind)
const MONDAY = 57
/** With the first of them read and measured. */
const withTheFirst = () => seeToTheMat(nextMorning(quiet(6)))

describe('the letters from away', () => {
  it('sends all twenty-four things once, from all twenty-four places, before any of them comes twice', () => {
    // 1. Set up: the numbers of the letters, five times round
    const rounds = [0, 1, 2, 3, 4].map(lap => Array.from({ length: LETTERS_IN_A_LAP }, (_, index) => awayLetter(lap * LETTERS_IN_A_LAP + index + 1)))

    // 2. Do one thing: see what is in each round, and from where
    const inEach = rounds.map(round => [new Set(round.map(({ job }) => job)).size, new Set(round.map(({ place }) => place)).size])

    // 3. Check: twenty-four of each, every time
    expect(LETTERS_IN_A_LAP).toBe(24)
    expect(inEach).toEqual(rounds.map(() => [24, 24]))
  })

  it('starts again with somebody else’s name, somewhere else, and a different thing wrong', () => {
    // 1. Set up: the first round, and the same things the second time and the third
    const numbers = AWAY_JOBS.map((_, index) => [index + 1, index + 25, index + 49])

    // 2. Do one thing: read all three letters about each
    const read = numbers.map(three => three.map(number => awayWords(String(number))))

    // 3. Check: the same thing to print, from three places, signed by three people, for three reasons
    read.forEach((three) => {
      const from = three.map(letter => letter.from as { name: string, place: string })
      expect(new Set(three.map(({ about }) => about)).size).toBe(1)
      expect([new Set(from.map(({ name }) => name)).size, new Set(from.map(({ place }) => place)).size, new Set(three.map(({ says }) => says[1])).size]).toEqual([3, 3, 3])
    })
  })

  it('knows you the second time a place writes, and has no line of its own in common with the first', () => {
    // 1. Set up: every place’s letter and its postcard from the first round, by the place
    const from = (number: number) => {
      const { place } = awayLetter(number)
      const letter = awayWords(String(number)).says
      return { place, own: [letter[0]!, letter.at(-1)!, postcardWords(`${number}:neat:1`)!.says.at(-1)!] }
    }
    const round = (lap: number) => Array.from({ length: LETTERS_IN_A_LAP }, (_, index) => from(lap * LETTERS_IN_A_LAP + index + 1)).sort((one, other) => one.place - other.place).map(({ own }) => own)
    const [first, second, third] = [round(0), round(1), round(2)]

    // 2. Do one thing: look for anything a place says in both of the first two rounds
    const again = second!.filter((own, place) => own.some(words => first![place]!.includes(words)))

    // 3. Check: nothing, and it never goes back to being a stranger
    expect(again).toEqual([])
    expect(third!.filter(([hello], place) => hello === first![place]![0])).toEqual([])
  })

  it('never has two alike next to each other, in what they are made of or what they ask of you', () => {
    // 1. Set up: the twenty-four, and the same with the first two both about gears
    const muddled = [AWAY_JOBS[1]!, AWAY_JOBS[8]!, ...AWAY_JOBS.filter((_, index) => index !== 1 && index !== 8)]

    // 2. Do one thing: check both
    const [asTheyAre, asTheyWere] = [checkAway(), checkAway(muddled)]

    // 3. Check: nothing wrong with the real ones, and the check does notice
    expect(asTheyAre).toEqual([])
    expect(asTheyWere.some(problem => problem.includes('gears'))).toBe(true)
  })

  it('comes first on the first Monday after the light, and then once a week', () => {
    // 1. Set up: a village where the light went round on a Monday, and one where it was a Sunday
    const [monday, sunday] = [quiet(1, {}, 50), quiet(0, {}, 56)]
    expect([isMonday(50), isMonday(57)]).toEqual([true, true])

    // 2. Do one thing: mend everything that comes, for four weeks
    const [one, other] = [playAway(monday, 80), playAway(sunday, 80)]

    // 3. Check: every Monday, and not the Monday it was lit
    expect(kinds(one, 'away').map(({ day }) => day)).toEqual([57, 64, 71, 78])
    expect(kinds(other, 'away').map(({ day }) => day)).toEqual([57, 64, 71, 78])
  })

  it('sends nothing at all before the light', () => {
    // 1. Set up: a village with everything mended but the light, on a Sunday
    const save = saveWith({ day: 56, open: everywhere, hasTicket: true, fitted: fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')) })

    // 2. Do one thing: go to bed for three weeks
    const later = Array.from({ length: 21 }).reduce<Save>(before => nextMorning(before), save)

    // 3. Check: nothing on the mat, and nothing asked for
    expect(isAfterTheLight(later)).toBe(false)
    expect(later.letters).toEqual([])
  })

  it('has never more than two on the mat, and one about a chapter goes first', () => {
    // 1. Set up: a Sunday night with a chapter to hear about, a postcard to come and a week’s letter due
    const save = { ...afterTheLight(50, 6), posted: [{ card: '1:neat:1', day: 51 }] }

    // 2. Do one thing: sleep, and then leave it all lying there for three weeks
    const morning = sleep(village, { ...save, minute: BEDTIME })
    const later = Array.from({ length: 21 }).reduce<Save>(before => nextMorning(before), morning)

    // 3. Check: the chapter, then the postcard, and the letter waits its turn
    expect(unread(morning).map(({ id }) => id)).toEqual(['chapter:other-light', 'postcard:1:neat:1'])
    expect(unread(later)).toHaveLength(2)
  })

  it('waits while there are two still to mend, and nobody says a word about it', () => {
    // 1. Set up: somebody who reads every letter and never makes a thing
    let save = quiet(1)

    // 2. Do one thing: go on like that for ten weeks
    while (save.day < 120)
      save = nextMorning(seeToTheMat(save))

    // 3. Check: two in the notebook and no more, and both of them can still be made
    expect(inEnvelopes(save)).toEqual([AWAY_JOBS[0], AWAY_JOBS[1]])
    expect(mendedAway(nextMorningMonday(pressCounter(makeIt(save, AWAY_JOBS[0]!)).save))).toBe(1)
  })
})

describe('one that has to be done again', () => {
  it('is not measured again, because you wrote the sizes down the first time', () => {
    // 1. Set up: a postcard on the mat about one that was made of the wrong thing
    const save: Save = { ...quiet(6), letters: [{ id: 'away:1', day: 50, isRead: true }, { id: 'postcard:1:wrong:1', day: MONDAY }], posted: [{ card: '1:wrong:1', day: 51 }] }

    // 2. Do one thing: read it
    const read = letterRead(save, 'postcard:1:wrong:1').save

    // 3. Check: it is in the notebook with its sizes, and the mat has nothing for the callipers
    expect([read.asked, read.measured.includes(AWAY_JOBS[0]!)]).toEqual([[AWAY_JOBS[0]], true])
    expect(matLabel(read)).toBe('Look at your letters')
  })

  it('counts as one of the two that are waiting, so there are never three', () => {
    // 1. Set up: two letters read, with the first of them posted in the wrong plastic
    const start = seeToTheMat(playWithout(quiet(1), MONDAY + 7))
    expect(inEnvelopes(start)).toHaveLength(2)
    const sent = pressCounter(makeIt(start, AWAY_JOBS[0]!, { plastic: 'PLA' })).save

    // 2. Do one thing: read whatever is on the mat for three weeks, and make nothing
    const most: number[] = []
    const after = playWithout(sent, sent.day + 21, save => most.push(inEnvelopes(save).length))

    // 3. Check: the one that was wrong is back, with the other, and nothing else has come on top of them
    expect([...inEnvelopes(after)].sort()).toEqual([AWAY_JOBS[0]!, AWAY_JOBS[1]!].sort())
    expect(Math.max(...most)).toBe(2)
  })
})

/** Every letter read, and nothing made, as far as this day. */
function playWithout(start: Save, until: number, each: (save: Save) => void = () => {}): Save {
  let save = start
  while (save.day < until) {
    save = seeToTheMat(nextMorning(save))
    each(save)
  }
  return save
}

/** The Monday after, with the mat seen to. */
function nextMorningMonday(save: Save): Save {
  let after = nextMorning(save)
  while (!isMonday(after.day))
    after = nextMorning(after)
  return seeToTheMat(after)
}

describe('mending what came in one', () => {
  it('is measured on the mat, once you have read it', () => {
    // 1. Set up: the first Monday
    const save = nextMorning(quiet(6))
    const [letter] = unread(save)

    // 2. Do one thing: read the letter
    const read = letterRead(save, letter!.id)

    // 3. Check: it is in the notebook, and the callipers are what comes next, now or later
    expect([save.day, letter!.id, matLabel(save)]).toEqual([MONDAY, 'away:1', 'Read the letter'])
    expect(inEnvelopes(read.save)).toEqual(['tap-handle'])
    expect([read.then, pressMat(read.save).then]).toEqual([{ kind: 'measure', part: 'tap-handle' }, { kind: 'measure', part: 'tap-handle' }])
    expect(matLabel(read.save)).toBe('Measure the end of the tap')
  })

  it('can be done for all twenty-four with nothing but the letter and the callipers', () => {
    // 1. Set up: a robot that works everything out from the words of the letter and what is on the page
    const start = quiet(1)

    // 2. Do one thing: play until the last of them has had its postcard
    const save = playAway(start, 57 + 7 * 25)

    // 3. Check: every one went off as good as it could be, and all twenty-four places are on the wall
    expect(mendedAway(save)).toBeGreaterThanOrEqual(LETTERS_IN_A_LAP)
    expect(postcardWall(save).map(card => card?.arrived)).toEqual(awayPlaces.map(() => 'neat'))
    expect(postcardsUp(save)).toBe(24)
  }, 20_000)

  it('is posted at Pat’s, which the line at the bottom says, and nobody has to be in', () => {
    // 1. Set up: the first one, made
    const save = makeIt(withTheFirst(), 'tap-handle')

    // 2. Do one thing: post it, with Pat there and without
    const [withPat, alone] = [pressCounter(save), pressCounter(save, false)]

    // 3. Check: gone, paid for with a quarter more for a neat one, and never in a wall or on the pegboard
    expect(nextFor(village, save, 'tap-handle')).toEqual({ words: 'Post the tap handle at Pat’s', to: { room: 'post-office', thing: 'counter' } })
    expect([withPat, alone].map(({ save: after }) => [after.cash - save.cash, inEnvelopes(after), after.carrying, after.fitted['tap-handle']])).toEqual([[50, [], [], undefined], [50, [], [], undefined]])
    expect([withPat.says[0]!.who, alone.says[0]!.who]).toEqual(['Pat', null])
  })

  it('has Pat say something else about it from one week to the next, for five weeks', () => {
    // 1. Set up: the first five letters, each answered in its own week
    const weeks = [1, 2, 3, 4, 5].map(number => ({ number, save: { ...quiet(6), asked: [AWAY_JOBS[number - 1]!], letters: [{ id: `away:${number}`, day: MONDAY, isRead: true as const }] } }))

    // 2. Do one thing: post each over the counter
    const said = weeks.map(({ number, save }) => pressCounter(makeIt(save, AWAY_JOBS[number - 1]!)).says[0]!.words)

    // 3. Check: five different lines, once the name of the place is taken out of them
    const plain = said.map((words, index) => words.toLowerCase().replace(awayPlaces[index]!.name.toLowerCase(), ''))
    expect(new Set(plain).size).toBe(5)
    expect(said.every((words, index) => words.toLowerCase().includes(awayPlaces[index]!.name.toLowerCase()))).toBe(true)
  })

  it('leaves nothing of it behind, so that the next one like it, months later, starts from an envelope', () => {
    // 1. Set up: the tap handle made, with a spare on the shelf, and an earlier try in the wrong plastic in your other hand
    const made = makeIt(withTheFirst(), 'tap-handle')
    const [print] = made.carrying
    const save: Save = { ...made, carrying: [{ ...print!, plastic: 'PLA' }, print!], shelf: [print!] }
    expect(Object.keys(save.settled)).toContain('tap-handle')

    // 2. Do one thing: post it
    const after = pressCounter(save).save

    // 3. Check: no spares, no sizes, nothing settled at the bench. One was paid for, and it was the good one
    expect([after.carrying, after.shelf, after.measured.includes('tap-handle'), after.settled['tap-handle']]).toEqual([[], [], false, undefined])
    expect(after.cash - save.cash).toBe(50)
    expect(after.posted.map(({ card }) => card)).toEqual(['1:neat:1'])
  })

  it('brings a postcard the Monday after, saying what came of it, and it goes on the wall', () => {
    // 1. Set up: the first one, posted that same Monday
    const posted = pressCounter(makeIt(withTheFirst(), 'tap-handle')).save

    // 2. Do one thing: sleep until the next
    let save = posted
    const early: string[] = []
    while (save.day < MONDAY + 7) {
      early.push(...unread(save).map(({ id }) => id))
      save = nextMorning(save)
    }

    // 3. Check: nothing until then. Then the postcard, and the next letter with it, and one place on the wall once it is read
    expect(early).toEqual([])
    expect(unread(save).map(({ id }) => id)).toEqual(['postcard:1:neat:1', 'away:2'])
    expect([postcardsUp(save), postcardsUp(seeToTheMat(save))]).toEqual([0, 1])
    expect(seeToTheMat(save).posted).toEqual([])
  })

  it('has a wrong one bring a postcard too, and then another try, and nobody tells you off', () => {
    // 1. Set up: the first one, made of something that will not do
    const sent = pressCounter(makeIt(withTheFirst(), 'tap-handle', { plastic: 'PLA' })).save

    // 2. Do one thing: read the postcard, and do it again
    const back = nextMorningMonday(sent)
    const again = pressCounter(makeIt(back, 'tap-handle')).save
    const after = nextMorningMonday(again)

    // 3. Check: it says what happened and asks for another, already measured. The second pays nothing and is the one on the wall
    const card = back.letters.find(({ id }) => aboutWhat(id).kind === 'postcard')!
    expect(card.id).toBe('postcard:1:wrong:1')
    expect(letterWords(card.id)!.says.at(-1)).toBe(ANOTHER_GO)
    expect([back.asked.includes('tap-handle'), back.measured.includes('tap-handle')]).toEqual([true, true])
    expect(again.cash).toBe(back.cash)
    expect(postcardWall(after)[0]).toMatchObject({ arrived: 'neat', go: 2 })
  })

  it('works with anything that went wrong at the bench, and the postcard is the one that says so', () => {
    // 1. Set up: a flask cap with no room in it, and one with too much
    const { fit } = find(village, 'flask-cap')

    // 2. Do one thing: read what comes back about each
    const cards = fitMistakes(fit!).map(mistake => postcardWords(`6:${mistake}:1`)!.says)

    // 3. Check: it works, one line, and never another go
    expect(cards).toHaveLength(2)
    cards.forEach((says) => {
      expect(says).toHaveLength(1)
      expect(says[0]).toContain('It works!')
    })
  })

  it('has something to say however any of them comes out, the first time and the next', () => {
    // 1. Set up: every letter for two rounds, made well enough
    const letters = Array.from({ length: 48 }, (_, index) => awayLetter(index + 1))

    // 2. Do one thing: read what happened
    const said = letters.map(letter => whatHappened({ letter, arrived: 'fine', go: 1 }))

    // 3. Check: forty-eight different things
    expect(new Set(said).size).toBe(48)
  })
})

function openAgain(save: object): Save {
  const read = decodeSave(village, JSON.parse(JSON.stringify(save)))
  if (!read.ok)
    throw new Error('It did not open')
  return read.value
}

describe('a village from before there were any', () => {
  it('opens, and has its first on the next Monday', () => {
    // 1. Set up: a save with nothing in it about what has been posted, and one with a card nobody wrote
    const { posted: _posted, ...old } = quiet(20)
    const muddled = { ...quiet(20), posted: [{ card: 'nonsense', day: 60 }] }

    // 2. Do one thing: open both, and play to Monday
    const [opened, tidied] = [old, muddled].map(save => openAgain(save))

    // 3. Check: both open, and the first letter is number one
    expect([opened!.posted, tidied!.posted]).toEqual([[], []])
    expect(kinds(nextMorningMonday(opened!), 'away').map(({ id }) => id)).toEqual(['away:1'])
  })
})
