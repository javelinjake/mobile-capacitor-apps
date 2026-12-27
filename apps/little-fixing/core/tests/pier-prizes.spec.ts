import type { Prize } from '../src/games'
import type { Room, Use } from '../src/places/types'
import type { Card, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { DUCKS, ducksToWin, hasRoomForACard, isBoardUp, PRIZES, prizesToday, win, yourDucks } from '../src/games'
import { tiles } from '../src/places/types'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { fitted, saveWith } from './save-with'

const onThePier = (changes: Partial<Save> = {}) => saveWith({ day: 20, fitted: fitted('hook-a-duck-rings', 'claw-finger', 'stall-pegs'), ...changes })
const cards = (count: number) => Array.from({ length: count }, (_, index): Card => ({ id: `card-${index}`, who: 'Pat', item: 'plant-pots', count: 1, day: 19, pays: 9, note: 0 }))

describe('what you win on the pier', () => {
  it('goes where it belongs: your bath, the box for the stall, the rack or the notice board', () => {
    // 1. Set up: an evening with a silk print left and one egg in the box
    const save = onThePier({ finishes: { silk: 1, wood: 0, glow: 0, beach: 0 }, stock: { 'dragon-eggs': 1 } })
    const [card] = cards(1)
    const prizes: Prize[] = [{ kind: 'duck', duck: 'duck-swan' }, { kind: 'egg' }, { kind: 'finish', finish: 'silk' }, { kind: 'card', card: card! }]

    // 2. Do one thing: win each of them
    const [duck, egg, finish, board] = prizes.map(prize => win(village, save, 'claw', prize))

    // 3. Check: each is where it goes, and nothing else has changed but today's go
    expect(yourDucks(duck!).map(({ name }) => name)).toEqual(['Beryl'])
    expect(egg!.stock).toEqual({ 'dragon-eggs': 2 })
    expect(finish!.finishes.silk).toBe(1 + PRIZES.finishPrints)
    expect(board!.cards).toEqual([card])
    expect({ ...egg!, stock: save.stock, goes: {} }).toEqual(save)
  })

  it('is never a duck you have, so nine days of ducks is all nine of them, once each', () => {
    // 1. Set up: nobody on your bath
    let save = onThePier()

    // 2. Do one thing: win the first duck there is, a day at a time, until there are none
    for (let duck = prizesToday(village, save, 'claw').ducks[0]; duck; duck = prizesToday(village, save, 'claw').ducks[0])
      save = win(village, { ...save, day: save.day + 1 }, 'claw', { kind: 'duck', duck })

    // 3. Check: nine days, nine ducks, one of each, and none left to win
    expect(save.day).toBe(29)
    expect(yourDucks(save)).toEqual(DUCKS)
    expect(Object.values(save.finds)).toEqual(DUCKS.map(() => 1))
    expect(ducksToWin(save)).toEqual([])
  })

  it('is never a finish that nobody sells, nor any finish before you have a stall to use it for', () => {
    // 1. Set up: a hundred days with a stall, and a hundred first weeks, when there is not even Pat’s step
    const days = Array.from({ length: 100 }, (_, index) => onThePier({ day: 20 + index }))
    const before = days.map((save, seed) => ({ ...save, seed, day: 1 + seed % 7, fitted: fitted('hook-a-duck-rings', 'claw-finger') }))

    // 2. Do one thing: see which finishes there are to win on each
    const [finishes, none] = [days, before].map(saves => new Set(saves.flatMap(save => prizesToday(village, save, 'hook-a-duck').finishes)))

    // 3. Check: all but beach, which you can only make yourself. And until the awning is up, none
    expect([...finishes!].sort()).toEqual(['glow', 'silk', 'wood'])
    expect([...none!]).toEqual([])
  })

  it('is never a card until there is a notice board to pin it to, with room on it', () => {
    // 1. Set up: a high street with a noticeboard that is only for reading, one where A does something with it, and a full board
    const save = onThePier()
    const street = (use: Use): Pick<Room, 'things'> => ({ things: [{ id: 'noticeboard', at: tiles(1, 1), use }] })

    // 2. Do one thing: ask whether it is up, and what there is to win with one and without
    const [today, then] = [isBoardUp(save, street({ kind: 'look', label: 'Read it', says: ['Lost: a cat.'] })), isBoardUp(save, street({ kind: 'pegboard' }))]
    const offered = [prizesToday(village, save, 'claw', false), prizesToday(village, save, 'claw', true), prizesToday(village, { ...save, cards: cards(village.rules.board.holds) }, 'claw', true)].map(({ card }) => card)

    // 3. Check: a card from Mr Cole for a few everyday things, that pays well, and only with somewhere to pin it
    expect([today, then]).toEqual([false, true])
    expect(offered.map(card => card !== null)).toEqual([false, true, false])
    expect(offered[1]).toMatchObject({ who: 'Mr Cole', day: 20 })
    expect(offered[1]!.pays).toBeGreaterThan(offered[1]!.count * Math.min(...village.everyday.map(({ sells }) => sells)))
    expect([hasRoomForACard(save), hasRoomForACard({ ...save, cards: cards(3) })]).toEqual([true, false])
  })

  it('is still there after closing and opening the app', () => {
    // 1. Set up: a duck won from the water, a card won from the claw, and a go in the middle of tomorrow
    const save = [
      (now: Save) => win(village, now, 'hook-a-duck', { kind: 'duck', duck: 'duck-little' }),
      (now: Save) => win(village, now, 'claw', { kind: 'card', card: prizesToday(village, now, 'claw', true).card! }),
    ].reduce((now, prize) => prize(now), onThePier())

    // 2. Do one thing: store it and read it back
    const back = decodeSave(village, JSON.stringify(save))

    // 3. Check: the very same
    expect(back).toEqual({ ok: true, value: save })
  })
})
