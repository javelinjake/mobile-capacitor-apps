import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { presentWords, village, wishers } from '@ld/little-fixing-core'
import { beforeEach, describe, expect, it } from 'vitest'
import { places } from '@/world/places'
import { saveWith } from '../../../core/tests/save-with'
import { standInCanvas } from './canvas'

beforeEach(() => standInCanvas())

const sprites = Object.entries(places).flatMap(([room, place]) => place.sprites.map(sprite => ({ room, sprite, picture: place.picture })))
const momentOf = (save: Save): Moment => ({ save, now: 1, isCalm: false, lamps: 0, you: { x: 0, y: 0 } })

describe('presents in the places they went to', () => {
  it.each(wishers(village))('stands in their place from the day they have it, and never before: %s', (who) => {
    // 1. Set up: a village where nobody has had anything, and one where only they have
    const [none, one] = [saveWith({}), saveWith({ presents: { [who]: 5 } })]

    // 2. Do one thing: look for every present there is, in both
    const out = [none, one].map(save => sprites.filter(({ sprite }) => sprite.name.startsWith('present-') && sprite.now!(momentOf(save)) !== null))

    // 3. Check: none, and then theirs, in the room it is said to be in, all of it inside the picture
    expect(out[0]).toEqual([])
    expect(out[1]!.map(({ sprite }) => sprite.name)).toEqual([`present-${who}`])
    const { room, sprite, picture } = out[1]![0]!
    expect(room).toBe(presentWords[who]!.stands.room)
    const bottom = sprite.feet + sprite.at!(momentOf(one!)).y
    expect(sprite.x >= picture.x && sprite.x + 14 <= picture.x + picture.width).toBe(true)
    expect(bottom - 14 >= picture.y && bottom <= picture.y + picture.height).toBe(true)
  })

  it('puts up the bunting, the shelf and the photograph, each once you have been given it', () => {
    // 1. Set up: a village with nothing for thanks, and one with all of it
    const names = ['stall-bunting', 'thank-you-shelf', 'everybody']
    const saves = [saveWith({}), saveWith({ rewards: names.map(name => name.replace('stall-', '')), fitted: { 'stall-pegs': { day: 1, plastic: 'ASA', pieces: 1 } } })]

    // 2. Do one thing: look for each
    const seen = saves.map(save => names.filter(name => sprites.find(({ sprite }) => sprite.name === name)!.sprite.now!(momentOf(save)) !== null))

    // 3. Check: none, and then all three
    expect(seen).toEqual([[], names])
  })
})
