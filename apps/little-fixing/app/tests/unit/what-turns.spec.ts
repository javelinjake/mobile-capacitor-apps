import type { RoomId, Save } from '@ld/little-fixing-core'
import { find, village } from '@ld/little-fixing-core'
import { describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import { goneIn, villageSave } from './down-the-line'

// Phaser itself will not start without a screen, and nothing here asks it to draw.
vi.mock('phaser', () => ({ BlendModes: { MULTIPLY: 1 } }))

/** Everything on the end of the mill’s axle, on both banks. */
const ON_THE_AXLE: [RoomId, string][] = [
  ['nether-creak', 'wheel'],
  ['nether-creak', 'whirligig'],
  ['nether-creak', 'roundabout'],
  ['nether-creak', 'water'],
  ['mill', 'works'],
  ['mill', 'shaft'],
  ['mill', 'stones'],
  ['mill', 'churn'],
  ['ferry-house', 'loom'],
  ['ferry-house', 'gramophone'],
]

const mended = { ...newGame(1).save, ...villageSave('nether-creak') }
/** The big gear went in this morning, and the rest of them a while ago. */
const thisMorning: Save = { ...mended, fitted: { ...mended.fitted, ...goneIn(['mill-wheel'], mended.day) } }

/** Which of them look any different over two and a half seconds. Water never lies quite still, so for that it is whether it is going anywhere. */
function moving(save: Save, isCalm = false) {
  return ON_THE_AXLE.filter(([room, name]) => {
    const sprite = places[room]!.sprites.find(one => one.name === name)!
    const looks = Array.from({ length: 25 }, (_, step) => poseOf(sprite, { save, now: step * 0.1, isCalm, lamps: 0, you: { x: 0, y: 0 } })!.look)
    return name === 'water' ? looks.some(look => look.startsWith('going')) && new Set(looks).size > 1 : new Set(looks).size > 1
  }).map(([, name]) => name)
}
const all = ON_THE_AXLE.map(([, name]) => name)

describe('what turns at Nether Creak', () => {
  it('is nothing until the last scene has shown it, and then all of it', () => {
    // 1. Set up: the big gear just in, before the last scene and after it
    const saves = [thisMorning, { ...thisMorning, seen: [...thisMorning.seen, 'nether-creak-mended'] }]

    // 2. Do one thing: watch everything on the axle for a while
    const turned = saves.map(save => moving(save))

    // 3. Check: not one of them, and then every one
    expect(turned).toEqual([[], all])
  })

  it('is all of it the next morning, for somebody who went home first', () => {
    // 1. Set up: the big gear in yesterday, and the last scene still to come
    // 2. Do one thing: watch
    const turned = moving({ ...thisMorning, day: thisMorning.day + 1 })

    // 3. Check: everything
    expect(turned).toEqual(all)
  })

  it('stops, all together, when the big gear is in the wrong plastic and cracks', () => {
    // 1. Set up: a month on, with the gear in something that was never going to last, and Perpetua after a new one
    const { plastic } = find(village, 'mill-wheel')
    const cracked: Save = { ...mended, day: 60, asked: ['mill-wheel'], fitted: { ...mended.fitted, 'mill-wheel': { day: 33, plastic: plastic === 'PLA' ? 'PETG' : 'PLA', pieces: 1 } } }

    // 2. Do one thing: watch
    const turned = moving(cracked)

    // 3. Check: nothing goes round
    expect(turned).toEqual([])
  })

  it('stays where it is with Steady lights on', () => {
    // 1. Set up: everything mended for days
    // 2. Do one thing: watch, for somebody who has asked for nothing to move by itself
    const turned = moving(mended, true)

    // 3. Check: nothing does
    expect(turned).toEqual([])
  })
})
