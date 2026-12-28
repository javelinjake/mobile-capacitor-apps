import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { aboutWhat, awayPlaces, book, canSend, decodeSave, farPlaces, farShort, farWords, firstMade, giftsCome, handedTo, hasWritten, isFarMapUp, isOnItsWay, letterWords, MOST_SPOOLS, press, printerSent, printersOutThere, printerToSend, putOnShelf, readLetter, rooms, sendingCosts, sendPrinter, shelfChoices, sleep, unread, village } from '../src'
import { checkSending } from '../src/check/sending'
import { afterTheLight } from './other-light-player'
import { saveWith } from './save-with'

const LATE = 22 * 60
const nextMorning = (save: Save): Save => sleep(village, { ...save, minute: LATE })
const read = (...ids: string[]) => ids.map(id => ({ id, day: 60, isRead: true as const }))
/** Somebody the bakery has written to, with the map up and plenty in the tin. */
const withTheMap = (changes: Partial<Save> = {}, ...more: string[]) => afterTheLight(50, 14, { cash: 9000, letters: read('chapter:other-light', 'away:1', 'away:3', 'postcard:1:neat:1', 'idea:printers', ...more), ...changes })
const send = (save: Save, place: string, spools: Save['sent'][number]['spools']) => sendPrinter(village, save, place, spools, 'A printer')
const about = (save: Save, kind: string) => save.letters.filter(({ id }) => aboutWhat(id).kind === kind).map(({ id }) => aboutWhat(id).about)
/** Every morning until this day, with everything on the mat read. */
function until(start: Save, day: number): Save {
  let save = start
  while (save.day < day) {
    save = nextMorning(save)
    for (const { id } of unread(save))
      save = readLetter(save, id)
  }
  return save
}

describe('a printer for somebody else', () => {
  it('starts with a letter two mornings after the first postcard, and never before the light', () => {
    // 1. Set up: somebody who has just read their first postcard, and somebody in June with one that should not be there
    const [after, june] = [afterTheLight(50, 14, { letters: [{ id: 'postcard:1:neat:1', day: 64, isRead: true }] }), saveWith({ day: 9 })]

    // 2. Do one thing: go to bed, and then again, reading whatever comes
    const mornings = [until(after, after.day + 1), until(after, after.day + 2)]

    // 3. Check: nothing the first morning, the letter and the map the second, and no map for anybody in June
    expect(mornings.map(save => about(save, 'idea'))).toEqual([[], ['printers']])
    expect([...mornings, june].map(isFarMapUp)).toEqual([false, true, false])
  })

  it('is asked about three weeks after the first letter, for somebody who never mends a thing for anywhere else', () => {
    // 1. Set up: somebody who read the ferry hut’s letter on day 64 and left it at that, and somebody who never opened it
    const [letter, unopened] = [{ id: 'away:1', day: 64, isRead: true as const }, { id: 'away:1', day: 64 }]
    const night = (letters: Save['letters'], day: number) => nextMorning(afterTheLight(50, day - 51, { letters: [...read('chapter:other-light'), ...letters] }))

    // 2. Do one thing: wake up the morning before three weeks are up, and on the morning they are
    const mornings = [night([letter], 84), night([letter], 85), night([unopened], 85)]

    // 3. Check: only the last day brings it, with the ferry hut to send one to, and an envelope nobody opens brings nothing
    expect(mornings.map(save => about(save, 'idea'))).toEqual([[], ['printers'], []])
    expect(hasWritten(mornings[1]!).map(({ id }) => id)).toEqual(['ferry'])
  })

  it('can go to anywhere that has written to you, and nowhere else', () => {
    // 1. Set up: the map up, with letters from the ferry hut and the bakery
    const save = withTheMap()

    // 2. Do one thing: try to send one to each place there is
    const goes = farPlaces.filter(({ id }) => canSend(village, save, id, ['PLA'])).map(({ id }) => id)

    // 3. Check: only the two that wrote
    expect(goes).toEqual(['ferry', 'bakery'])
    expect(hasWritten(save).map(({ id }) => id)).toEqual(goes)
  })

  it('costs what the map says and the price of the spools, and shows as one line at bedtime', () => {
    // 1. Set up: somebody with £9,000
    const save = withTheMap()
    const costs = sendingCosts(village, 'bakery', ['PLA', 'TPU'])

    // 2. Do one thing: send one to the bakery with two spools in it
    const after = printerSent(village, save, 'bakery', ['PLA', 'TPU']).save

    // 3. Check: it is the printer, and each spool at Pat’s price, and the day’s page has a line for it
    expect(costs).toBe(farPlaces.find(({ id }) => id === 'bakery')!.costs + 14 + 22)
    expect(after.cash).toBe(save.cash - costs)
    expect(after.today.at(-1)).toEqual({ what: 'bought', name: 'A printer for the bakery', count: 1, money: -costs })
  })

  it.each<[string, Partial<Save>, Save['sent'][number]['spools']]>([
    ['without the money', { cash: 900 }, ['PLA']],
    ['with nothing to print with', {}, []],
    ['with more spools than fit', {}, ['PLA', 'PETG', 'TPU']],
    ['with the same spool twice', {}, ['PLA', 'PLA']],
    ['while the last one is still on its way', { sent: [{ place: 'bakery', day: 64, spools: ['PLA'] }] }, ['PLA']],
  ])('goes nowhere %s', (_, changes, spools) => {
    // 1. Set up: somebody at the map who is not ready
    const save = withTheMap(changes)

    // 2. Do one thing: try to send one
    const after = send(save, 'bakery', spools)

    // 3. Check: the very same village
    expect(after).toBe(save)
  })

  it('takes a few days of anybody’s takings, wherever it goes', () => {
    // 1. Set up: what a day after the ending brings in, from the simulator
    const [least, most] = [400, 500]

    // 2. Do one thing: read every price on the map
    const days = farPlaces.map(({ costs }) => [costs / most, costs / least])

    // 3. Check: never less than two days, and never a whole week
    expect(Math.min(...days.map(([soonest]) => soonest!))).toBeGreaterThanOrEqual(2)
    expect(Math.max(...days.map(([, latest]) => latest!))).toBeLessThan(6)
  })

  it('brings a letter in two to four days about the first thing they made, and it depends on the spool', () => {
    // 1. Set up: one printer with what the bakery had in mind, and one with something else
    const saves = [send(withTheMap(), 'bakery', ['PLA']), send(withTheMap(), 'bakery', ['Nylon'])]

    // 2. Do one thing: live through four days of each
    const after = saves.map(save => until(save, save.day + 4))

    // 3. Check: both have written, about two different things, and neither is on its way any more
    expect(after.map(save => firstMade(save, 'bakery'))).toEqual(['hoped', 'other'])
    expect(after.map(save => letterWords(`print:${about(save, 'print')[0]}`)!.says[0])).toEqual([farWords.bakery!.hoped, farWords.bakery!.other])
    expect([saves[0]!, after[0]!].map(save => isOnItsWay(save, 'bakery'))).toEqual([true, false])
    expect(about(nextMorning(saves[0]!), 'print')).toEqual([])
  })

  it('goes on bringing letters from a place you have helped, for about a month', () => {
    // 1. Set up: a printer at the bakery
    const save = send(withTheMap(), 'bakery', ['PLA'])

    // 2. Do one thing: live through four weeks
    const after = until(save, save.day + 28)

    // 3. Check: three letters, each once, and the last two about something new
    expect(about(after, 'print')).toEqual(['bakery:1:hoped', 'bakery:1:next', 'bakery:1:later'])
  })

  it('has somewhere for a second printer, and for every one after that, and never ends', () => {
    // 1. Set up: somebody who sends the bakery another as soon as it has written about the last
    let save = withTheMap({ cash: 90_000 })

    // 2. Do one thing: do that five times
    for (let go = 0; go < 5; go++)
      save = until(send(save, 'bakery', ['PLA']), save.day + 5)

    // 3. Check: the second is for them, and each after that is handed on to somebody different
    const said = [1, 2, 3, 4, 5].map(go => letterWords(`print:bakery:${go}:hoped`)!.says[0])
    expect(save.sent).toHaveLength(5)
    expect(about(save, 'print').filter(one => one.endsWith(':hoped'))).toHaveLength(5)
    expect(said[1]).toBe(farWords.bakery!.second)
    expect(new Set(said).size).toBe(5)
    expect(new Set(farPlaces.map(({ id }) => handedTo(id, 3).to)).size).toBeGreaterThan(5)
  })

  it('never brings the same words twice from anywhere', () => {
    // 1. Set up: every letter the first six printers to each place could bring, one of each kind
    const news = ['hoped', 'next', 'later'] as const
    const abouts = (place: string) => [...news.map(one => `${place}:1:${one}`), ...[2, 3, 4, 5, 6].map(go => `${place}:${go}:hoped`)]

    // 2. Do one thing: read all of them, a place at a time
    const read = farPlaces.map(({ id }) => abouts(id).flatMap(about => letterWords(`print:${about}`)!.says))

    // 3. Check: nothing in any of them has been said before
    expect(read.map(says => says.filter((words, index) => says.indexOf(words) !== index))).toEqual(farPlaces.map(() => []))
  })

  it('sends a small thing for your shelf from eight of the places, which can go up and is never for sale', () => {
    // 1. Set up: a printer at the lighthouse, and its second letter read
    const save = withTheMap({ rewards: ['home-shelf'] }, 'print:lighthouse:1:next')

    // 2. Do one thing: put what came on the shelf
    const after = putOnShelf(village, save, 0, 'far-lighthouse')

    // 3. Check: it is there to choose, it is up, it is not in the box for the stall, and there are eight in all
    expect(giftsCome(save)).toEqual(['far-lighthouse'])
    expect(shelfChoices(village, save)).toContain('far-lighthouse')
    expect(after.homeShelf[0]).toBe('far-lighthouse')
    expect(after.stock).toEqual(save.stock)
    expect(farPlaces.filter(({ gift }) => gift)).toHaveLength(8)
  })

  it('fills a line in the book, one for each place that has written back', () => {
    // 1. Set up: two places with printers, and only one of them heard from
    const save = withTheMap({ sent: [{ place: 'ferry', day: 61, spools: ['ASA'] }, { place: 'bakery', day: 64, spools: ['PLA'] }] }, 'print:ferry:1:hoped')

    // 2. Do one thing: read that line
    const line = book(village, save).lines.find(({ id }) => id === 'printers')

    // 3. Check: one, out of all twenty-four
    expect(line).toEqual({ id: 'printers', done: 1, of: 24, isBlank: false })
  })

  it('counts a place once, however many letters it has written, and only from a letter you have read', () => {
    // 1. Set up: three letters from one place, the last of two from another, one still on the mat, and a second printer’s with no first
    const save = withTheMap({ letters: [...read('print:ferry:1:hoped', 'print:ferry:1:next', 'print:ferry:1:later', 'print:bakery:1:next', 'print:lock:2:hoped'), { id: 'print:school:1:hoped', day: 60 }] })

    // 2. Do one thing: count the places that have told you what they made, and ask each of them
    const count = printersOutThere(save)
    const each = farPlaces.filter(({ id }) => firstMade(save, id) !== null).map(({ id }) => id)

    // 3. Check: only the ferry hut, both ways
    expect([count, each]).toEqual([1, ['ferry']])
  })

  it('opens at the map in the post office, and is mentioned until you have sent one', () => {
    // 1. Set up: the map, somebody who has never looked at it, and somebody who has sent one
    const map = rooms['post-office'].things.find(({ id }) => id === 'far-map')!
    const save = withTheMap()

    // 2. Do one thing: press A on it
    const { save: looked, then } = press(village, save, { thing: map }, 0)

    // 3. Check: its page opens, and the line at the bottom goes from the map, to a place, to nothing
    expect(then).toEqual({ kind: 'far-map' })
    expect([save, looked, send(looked, 'bakery', ['PLA'])].map(one => printerToSend(village, one)?.words)).toEqual(['There’s a map up at Pat’s', 'You could send a printer to the ferry hut', undefined])
  })

  it('is never mentioned to somebody who has seen the map and has not the money', () => {
    // 1. Set up: the cheapest printer there is, with the dearest spool, and somebody who has looked at the map
    const cheapest = Math.min(...hasWritten(withTheMap()).map(({ id }) => sendingCosts(village, id, [])))
    const dearest = Math.max(...village.plastics.map(({ costs }) => costs))
    const withPounds = (cash: number) => withTheMap({ cash, seen: ['been-far-map'] })

    // 2. Do one thing: read the line at the bottom with nothing, with a pound too little and with just enough
    const lines = [0, cheapest + dearest - 1, cheapest + dearest].map(cash => printerToSend(village, withPounds(cash))?.words)

    // 3. Check: nothing until there is enough, and then where it could go
    expect(lines).toEqual([undefined, undefined, 'You could send a printer to the bakery'])
  })

  it('opens an old village with none sent, and lets go of a place it has never heard of', () => {
    // 1. Set up: a village from before there was any of this, and one with a place from some other version
    const { sent: _none, ...old } = withTheMap()
    const newer = withTheMap({ sent: [{ place: 'the-moon', day: 60, spools: ['PLA'] }, { place: 'bakery', day: 61, spools: ['PLA'] }] })

    // 2. Do one thing: open both
    const opened = [old, newer].map(save => decodeSave(village, save))

    // 3. Check: both open, with nothing sent and with only the bakery
    expect(opened.map(read => read.ok && read.value.sent.map(({ place }) => place))).toEqual([[], ['bakery']])
  })

  it('has every place that writes on the map, in the same order, with its own words and nobody on top of anybody', () => {
    // 1. Set up: two places on the same spot, for the check to find
    const muddled = farPlaces.map((place, index) => index === 1 ? { ...place, at: farPlaces[0]!.at } : place)

    // 2. Do one thing: check the map as it is, and as that
    const [asItIs, asThat] = [checkSending(), checkSending(muddled)]

    // 3. Check: nothing wrong with it, and the muddle is found
    expect(asItIs).toEqual([])
    expect(asThat).toEqual(['“ferry” and “mountain-hut” are on top of each other on Pat’s map'])
    expect([awayPlaces.length, MOST_SPOOLS]).toEqual([farPlaces.length, 2])
    expect(new Set(farPlaces.map(({ id }) => farShort(id))).size).toBeGreaterThan(20)
  })
})
