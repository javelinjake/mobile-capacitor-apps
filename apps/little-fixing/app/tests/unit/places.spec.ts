import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Moment, Place, Sprite } from '@/world/places/types'
import { everyPart, FOR_THE_SKERRY, rooms, village, villages } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { questsAnswered } from './side-quests'

const start = newGame(1).save
/** Everything mended, everything owned, and every side quest over with the first of its two answers. */
const done: Save = {
  ...start,
  day: 60,
  hasTicket: true,
  place: 'works-3',
  fitted: Object.fromEntries(everyPart(village).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])),
  // What you get for a village is standing in it.
  rewards: villages.map(({ gives }) => gives.reward),
  // The lens only turns once the light has been round.
  seen: ['the-light'],
  quests: questsAnswered(0),
}
/** The same village, if you had said the other thing to everybody. */
const otherwise: Save = { ...done, quests: questsAnswered(1) }
const at = (save: Save, now = 0, isCalm = false): Moment => ({ save, now, isCalm, lamps: 1, you: { x: 0, y: 0 } })
const lookOf = (sprite: Sprite, moment: Moment) => sprite.now ? sprite.now(moment) : Object.keys(sprite.looks)[0]!
const paint = ({ looks }: Sprite, look: string) => typeof looks === 'function' ? looks(look) : looks[look]!()
/** Ten seconds, four times a second: long enough for any loop to come round. */
const moments = Array.from({ length: 40 }, (_, index) => index / 4)

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

describe.each(Object.entries(places) as [RoomId, Place][])('the picture of %s', (id, place) => {
  const room = rooms[id]

  it('covers the map, and all the camera may show', () => {
    // 1. Set up: the picture, the map and what the camera may show
    const { picture, bounds } = place
    const holds = (area: typeof bounds) => picture.x <= area.x && picture.y <= area.y && picture.x + picture.width >= area.x + area.width && picture.y + picture.height >= area.y + area.height

    // 2. Do one thing: paint the ground
    const ground = place.paint()

    // 3. Check: it is the size it says, holds what the camera shows, and is small enough for an old phone
    expect([ground.width, ground.height]).toEqual([picture.width, picture.height])
    expect(holds(bounds)).toBe(true)
    expect(Math.max(picture.width, picture.height)).toBeLessThanOrEqual(2048)
  })

  it('shows every broken thing in it, and shows it differently once it is mended', () => {
    // 1. Set up: what is broken here. What Merrin came for goes home with them, so it was never here to be seen
    const broken = room.things.flatMap(({ use }) => use.kind === 'part' && use.part !== FOR_THE_SKERRY ? [use.part] : [])
    const seen = (part: string, save: Save) => place.sprites.filter(sprite => sprite.part === part).map(sprite => lookOf(sprite, at(save))).filter(look => look !== null).join()

    // 2. Do one thing: look at each before and after
    const same = broken.filter(part => [done, otherwise].some(save => seen(part, save) === '' || seen(part, start) === seen(part, save)))

    // 3. Check: all of them change
    expect(same).toEqual([])
  })

  it('has a name for every sprite and a picture for everything it can look like', () => {
    // 1. Set up: all the looks each thing has in ten seconds, before and after
    const looks = place.sprites.map(sprite => ({ sprite, looks: new Set([start, done, otherwise].flatMap(save => moments.map(now => lookOf(sprite, at(save, now)))).filter(look => look !== null)) }))

    // 2. Do one thing: paint them all
    const empty = looks.flatMap(({ sprite, looks: all }) => [...all].filter(look => !(paint(sprite, look)?.width > 0)).map(look => `${sprite.name}/${look}`))

    // 3. Check: none is missing, none has too many, and no two sprites share a name
    expect(empty).toEqual([])
    expect(looks.filter(({ looks: all }) => all.size > 40).map(({ sprite }) => sprite.name)).toEqual([])
    expect(new Set(place.sprites.map(({ name }) => name)).size).toBe(place.sprites.length)
  })

  it('keeps still when things should be calm', () => {
    // 1. Set up: everything mended, with reduced motion on
    const isStillIn = (save: Save, sprite: Sprite) => new Set(moments.map(now => JSON.stringify([lookOf(sprite, at(save, now, true)), sprite.at?.(at(save, now, true)), sprite.alpha?.(at(save, now, true))]))).size === 1

    // 2. Do one thing: watch it for ten seconds
    const moving = place.sprites.filter(sprite => ![done, otherwise].every(save => isStillIn(save, sprite))).map(({ name }) => name)

    // 3. Check: nothing has moved
    expect(moving).toEqual([])
  })

  it('has the cat where the map says it is', () => {
    // 1. Set up: the cat's tile, if it is here
    const cat = room.things.find(({ id: thing }) => thing === 'cat')

    // 2. Do one thing: look for its picture
    const sprite = place.sprites.find(({ name }) => name === 'cat')

    // 3. Check: both or neither, and in the same spot
    expect(sprite !== undefined).toBe(cat !== undefined)
    if (cat && sprite)
      expect([Math.round((sprite.x + 3) / 16), Math.floor((sprite.feet - 1) / 16)]).toEqual([cat.at[0]!.x, cat.at[0]!.y])
  })
})
