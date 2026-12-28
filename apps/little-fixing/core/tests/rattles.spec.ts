import type { Save, SmallThing } from '../src'
import { describe, expect, it } from 'vitest'
import { labelFor, lastHeard, press, rooms, smallThing, smallThings, smallThingsDone, smallThingToday, smallWords, targetOn, village, walkTo } from '../src'
import { checkSmallThings } from '../src/check/small-things'
import { mightRattle, soundsFrom } from '../src/play/rattle'
import { noSmallThings, whatRattles } from '../src/rules/small-things'
import { allOfIt } from './save-with'

type Rattle = Extract<SmallThing, { kind: 'rattle' }>
/** A quiet morning in January, a year on from the light, with everything mended. */
const quiet = (day: number, changes: Partial<Save> = {}) => allOfIt({ day, minute: 600, small: noSmallThings(), ...changes })
/** The same with this to see to. */
const withOne = (id: string, changes: Partial<Save> = {}) => quiet(141, { small: { ...noSmallThings(), id, day: 141, came: { [id]: 141 } }, ...changes })
const RATTLES = smallThings.filter((thing): thing is Rattle => thing.kind === 'rattle')
const thingIn = (room: keyof typeof rooms, id: string) => rooms[room].things.find(thing => thing.id === id)!

describe('something rattling', () => {
  it.each(RATTLES.map(thing => [thing.id, thing] as const))('%s is found by listening, and never by looking', (_, thing) => {
    // 1. Set up: the room on that day
    const save = withOne(thing.id)
    const right = whatRattles(save, thing)
    const { names, mended } = smallWords.rattles[thing.id]!

    // 2. Do one thing: listen to all of it, and leave what it is until last
    const order = [...thing.looks.keys()].sort((one, other) => Number(one === right) - Number(other === right))
    let now = save
    const said = order.map((index) => {
      const target = { thing: thingIn(thing.room, thing.looks[index]!) }
      expect(labelFor(village, now, target)).toBe(smallWords.listenTo(names[index]!))
      const after = press(village, now, target, 0)
      now = after.save
      return after.says.map(({ words }) => words)
    })

    // 3. Check: only how loud it is, and from where, until the last, and that is the end of it
    const heard = smallWords.everySound()
    expect(said.slice(0, -1).flat().every(words => heard.includes(words))).toBe(true)
    expect(said.at(-1)).toEqual([smallWords.itIs(names[right]!), mended])
    expect(smallThingsDone(now)).toBe(1)
  })

  it('says how loud it is and which way, and both are true', () => {
    // 1. Set up: every rattle, on a day when each thing it could be is the one
    const pairs = RATTLES.flatMap(thing => thing.looks.flatMap((_, here) => thing.looks.flatMap((_, there) => here === there ? [] : [{ thing, here, there }])))
    const middle = (thing: (typeof pairs)[number]['thing'], index: number) => {
      const { at } = thingIn(thing.room, thing.looks[index]!)
      return { x: (at[0]!.x + at.at(-1)!.x) / 2, y: (at[0]!.y + at.at(-1)!.y) / 2 }
    }

    // 2. Do one thing: listen at each of the others
    const heard = pairs.map(({ thing, here, there }) => ({ ...soundsFrom(thing, here, there), ear: middle(thing, here), rattle: middle(thing, there) }))

    // 3. Check: it is that way, and louder is never further than quieter
    const farOf = (how: string) => heard.filter(one => one.how === how).map(({ ear, rattle }) => Math.hypot(ear.x - rattle.x, ear.y - rattle.y))
    expect(heard.filter(({ from, ear, rattle }) => !({ left: rattle.x < ear.x, right: rattle.x > ear.x, up: rattle.y < ear.y, down: rattle.y > ear.y })[from])).toEqual([])
    expect(Math.max(...farOf('close'))).toBeLessThan(Math.min(...farOf('nearer')))
    expect(Math.max(...farOf('nearer'))).toBeLessThan(Math.min(...farOf('far')))
  })

  it('is found in three goes or four by anybody who goes by what they hear', () => {
    // 1. Set up: every rattle on forty days, so that each is a different thing in the room
    const days = RATTLES.flatMap(thing => Array.from({ length: 40 }, (_, seed) => withOne(thing.id, { seed })))

    // 2. Do one thing: go where the line at the bottom sends you, until it stops
    const goes = days.map((start) => {
      let [save, count] = [start, 0]
      for (; smallThingToday(save); count++) {
        const thing = smallThingToday(save) as Rattle
        save = press(village, save, { thing: thingIn(thing.room, thing.looks[mightRattle(save, thing)]!) }, 0).save
      }
      return count
    })

    // 3. Check: never more than four, and about two and a half as a rule, where trying them in turn is three and a half
    expect(Math.max(...goes)).toBeLessThanOrEqual(4)
    expect(goes.reduce((sum, count) => sum + count, 0) / goes.length).toBeLessThan(2.8)
  })

  it('can be listened to again at the same thing, and is as loud as it was', () => {
    // 1. Set up: a thing in the café that is not the one
    const save = withOne('rattle-cafe')
    const cafe = smallThing('rattle-cafe') as Rattle
    const wrong = whatRattles(save, cafe) === 0 ? 1 : 0
    const listen = (from: Save) => press(village, from, { thing: thingIn('cafe', cafe.looks[wrong]!) }, 0)

    // 2. Do one thing: listen to it twice
    const once = listen(save)
    const twice = listen(once.save)

    // 3. Check: the same words, the same loudness, one thing listened to, and a new village so that it is heard
    expect(twice.says).toEqual(once.says)
    expect([lastHeard(save), lastHeard(twice.save)]).toEqual([null, soundsFrom(cafe, wrong, whatRattles(save, cafe)).how])
    expect(twice.save.small.got).toEqual([wrong])
    expect(twice.save).not.toBe(once.save)
  })

  it('is never behind something else, whatever side quests you have done', () => {
    // 1. Set up: every room with a rattle in it, with every side quest done and with none begun
    const saves = [quiet(141), quiet(141, { quests: {} })]
    const hidden = { ...smallThing('rattle-cafe')!, looks: ['cakes', 'menu', 'corner-table', 'plant', 'umbrellas', 'window-seat'] } as SmallThing

    // 2. Do one thing: walk up to each thing in it that could be the one, from the way in
    const missed = saves.flatMap(save => RATTLES.flatMap(({ id, room, looks }) => looks.filter((look) => {
      const thing = thingIn(room, look)
      const from = Object.values(rooms[room].entrances)[0]!.at
      return !thing.at.some((tile) => {
        const target = targetOn(rooms[room], save, tile, [])
        return target && 'thing' in target && target.thing === thing && walkTo(rooms[room], save, from, tile, []).then === 'press'
      })
    }).map(look => `${id}: ${look}`)))

    // 3. Check: A gets you every one, and the check finds the café’s corner table, which a side quest stands in front of
    expect(missed).toEqual([])
    expect(checkSmallThings([hidden])).toContain('“rattle-cafe” listens to “corner-table”, and something else can be in front of it')
  })

  it('leaves the clock in every other room alone', () => {
    // 1. Set up: something rattling at Pat’s, where there is a clock, and the clocks in the flats
    const save = withOne('rattle-post')

    // 2. Do one thing: see what A does at each
    const labels = [thingIn('post-office', 'clock'), thingIn('flats', 'clocks')].map(thing => labelFor(village, save, { thing }))

    // 3. Check: only the one at Pat’s is worth listening to
    expect(labels).toEqual(['Listen to the clock', 'Look at the alarm clocks'])
  })
})
