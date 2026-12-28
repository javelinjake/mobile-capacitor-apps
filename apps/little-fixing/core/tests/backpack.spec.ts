import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { rooms } from '../src/places/rooms'
import { press } from '../src/play/press'
import { playScene, sceneIn, sceneWith } from '../src/play/scenes'
import { talkTo } from '../src/play/talk'
import { gearCosts } from '../src/rules/buying'
import { village } from '../src/rules/village'
import * as told from '../src/story/told'
import { fitted, saveWith } from './save-with'

const costs = gearCosts(village, saveWith({}), 'backpack')
const out = (changes: Partial<Save> = {}) => saveWith({ day: 2, minute: 600, open: ['home', 'street'], fitted: fitted('gate-handle'), seen: ['first-morning'], cash: costs, ...changes })

describe('hearing about the backpack', () => {
  it('is from Bex, the first time you are home with the money for one', () => {
    // 1. Set up: a pound short, with just enough, and with enough on a morning when you cannot get out of the gate
    const saves = [out({ cash: costs - 1 }), out(), out({ fitted: {}, open: ['home'] })]

    // 2. Do one thing: walk into the kitchen each time
    const scenes = saves.map(save => sceneIn(village, save, 'kitchen')?.id ?? null)

    // 3. Check: only with the money, and a way to Pat’s to spend it
    expect(scenes).toEqual([null, 'bex-backpack', null])
  })

  it('says what Pat charges, how many it holds and where to look', () => {
    // 1. Set up: just enough money
    const save = out()

    // 2. Do one thing: hear it, by walking in and by talking to Bex
    const [walkedIn, talked] = [playScene(village, save, sceneIn(village, save, 'kitchen')!), talkTo(village, save, 'Bex')]

    // 3. Check: the same words both ways, with the price and the number from the table
    const words = walkedIn.says.map(line => line.words).join(' ')
    expect(words).toContain(`£${costs}`)
    expect(words).toContain('Four things')
    expect(words).toContain('bottom of the list')
    expect(talked.says).toEqual(walkedIn.says)
  })

  it('is once, and never when you have one', () => {
    // 1. Set up: Bex has said it, and somebody with a backpack who has not heard it
    const heard = playScene(village, out(), sceneIn(village, out(), 'kitchen')!).save
    const has = out({ canCarry: 4, gear: ['backpack'] })

    // 2. Do one thing: walk into the kitchen again
    const scenes = [heard, has].flatMap(save => [sceneIn(village, save, 'kitchen'), sceneWith(village, save, 'Bex')])

    // 3. Check: not a word, there or anywhere else
    expect(scenes).toEqual([null, null, null, null])
  })

  it('is not said over again by the game when you walk back for something you left', () => {
    // 1. Set up: two jobs finished and bare hands, for somebody Bex has told, and somebody nobody has
    const shelf = [{ part: 'radio-knob', plastic: 'ASA' as const }, { part: 'cup-hooks', plastic: 'PLA' as const }]
    const saves = [['bex-backpack'], []].map(seen => out({ cash: 0, asked: ['radio-knob', 'cup-hooks'], shelf, seen: ['first-morning', 'left-one-behind', ...seen] }))

    // 2. Do one thing: go back to the shelf
    const says = saves.map(save => press(village, save, { thing: rooms.bedroom.things.find(({ id }) => id === 'shelf')! }, 0).says)

    // 3. Check: only the one who has not been told
    expect(says.map(lines => lines.includes(told.first.backpack[0]!))).toEqual([false, true])
  })
})
