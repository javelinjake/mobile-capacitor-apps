import type { Tile } from '../src/rules/walk'
import { describe, expect, it } from 'vitest'
import { describe as describeRoom } from '../src/places/describe'
import { isFree } from '../src/places/looking'
import { rooms } from '../src/places/rooms'
import { saveWith } from './save-with'

/** What somebody listening hears about the high street, standing here and looking down, with Len on that tile. */
function hear(at: Tile, len: Tile): string {
  return describeRoom(rooms.street, saveWith(), at, 'down', [{ who: 'Len', at: len }], null)
}

describe('where somebody is, for a player who is listening', () => {
  it.each<[string, Tile, string]>([
    ['on a slant', { x: -3, y: -2 }, 'Len is three steps left and two up.'],
    ['on a slant, one step across', { x: 1, y: 2 }, 'Len is one step right and two down.'],
    ['in a straight line', { x: 0, y: -4 }, 'Len is four steps up.'],
    ['at your elbow', { x: -1, y: 0 }, 'Len is next to you, left.'],
  ])('gives both ways to walk: %s', (_, away, expected) => {
    // 1. Set up: you in the middle of the high street, and Len that far away
    const at = { x: 20, y: 14 }

    // 2. Do one thing: stop and listen
    const heard = hear(at, { x: at.x + away.x, y: at.y + away.y })

    // 3. Check: following the words takes you to him
    expect(heard).toContain(expected)
  })
})

describe('the words about where you are', () => {
  it('call things what everybody calls them, and get “is” and “are” right', () => {
    // 1. Set up: Mags at the flats, the greenhouse beside them, and the lens at the top of the lighthouse
    const { entrances } = rooms.street
    const byTheFlats = entrances['from-flats']!.at
    const byTheLens = rooms['lens-room'].spots['by-lens-gear']!.at

    // 2. Do one thing: listen beside each of them, looking the other way
    const heard = [
      describeRoom(rooms.street, saveWith(), byTheFlats, 'down', [{ who: 'Mags', at: { x: byTheFlats.x + 2, y: byTheFlats.y } }], null),
      describeRoom(rooms.street, saveWith(), { x: 10, y: 14 }, 'down', [], null),
      describeRoom(rooms['lens-room'], saveWith(), byTheLens, 'down', [], null),
    ]

    // 3. Check: one Mags, several flats, the greenhouse and not its “vent clips”, and one lens
    expect(heard[0]).toContain('Mags is two steps right.')
    expect(heard[0]).toContain('The flats are next to you, up.')
    expect(heard[1]).toContain('The greenhouse is ')
    expect(heard[2]).toContain('The lens is ')
  })

  it('always name something to walk to, however far away it is', () => {
    // 1. Set up: every tile you can stand on in the three biggest empty places, with nobody about and nothing in front of you
    const save = saveWith()
    const spots = [rooms.works, rooms.allotments, rooms.observatory].flatMap(room =>
      room.map.flatMap((row, y) => [...row].map((_, x) => ({ room, at: { x, y } }))).filter(({ at }) => isFree(room, save, at, [])))

    // 2. Do one thing: listen on every one of them
    const bare = spots.filter(({ room, at }) => describeRoom(room, save, at, 'down', [], null) === `${room.name}.`)

    // 3. Check: not one says only the name of the place
    expect(spots.length).toBeGreaterThan(1000)
    expect(bare).toEqual([])
  })

  it('say only what is close when something is, so there is not too much to listen to', () => {
    // 1. Set up: beside the tram on the high street, with Len two steps away and all the shops further off
    const at = { x: 20, y: 14 }

    // 2. Do one thing: stop and listen
    const heard = hear(at, { x: 22, y: 14 })

    // 3. Check: the two that are close, the nearest first, and nothing else
    expect(heard).toBe('The high street. The tram is next to you, right. Len is two steps right.')
  })
})
