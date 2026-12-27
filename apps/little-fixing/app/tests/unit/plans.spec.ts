import type { PlanId, RoomId, Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { band, dayName, plans, tinyPlaces, weatherOn } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hear } from '@/game/hearing'
import { drawnTiny } from '@/world/art/plans/tiny'
import { places } from '@/world/places'
import { winterSave } from './after-the-light'
import { standInCanvas } from './canvas'
import { gameWith } from './page'

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

const saveOf = (patch: Partial<Save> = {}) => gameWith(winterSave([], patch)).getShown().save
const at = (save: Save, now = 0, isCalm = false): Moment => ({ save, now, isCalm, lamps: 1, you: { x: 0, y: 0 } })
type Stage = 'pegs' | 'half' | 'done'

/** One plan, at one of its stages. */
function only(id: PlanId, stage: Stage): Save['plans'] {
  const { money, pieces, choices } = plans.find(plan => plan.id === id)!
  const prints = Object.values(pieces).reduce((sum, count) => sum + count, 0)
  return { [id]: { money: stage === 'pegs' ? 0 : stage === 'half' ? money - 1 : money, prints: stage === 'pegs' ? 0 : prints, made: stage === 'pegs' ? {} : pieces, ...choices && { choice: 'cat' }, ...stage === 'done' && { day: 50 } } }
}
const EVERY_ROOM = Object.keys(places) as RoomId[]
/** Everything that shows in the village, and as what. */
const seenIn = (save: Save, isCalm = false) => EVERY_ROOM.flatMap(room => places[room].sprites.map(sprite => `${room} ${sprite.name} ${sprite.now ? sprite.now(at(save, 0, isCalm)) : 'always'}`)).filter(line => !line.endsWith(' null'))
/** The village it is held up against is only looked at once, because that is every room there is. */
function added(save: Save, to: Save): string[] {
  const before = new Set(seenIn(to, true))
  return seenIn(save, true).filter(line => !before.has(line))
}

describe('how the village plans are drawn', () => {
  it.each(plans.map(({ id }) => id))('looks different with pegs in, half built and done: %s', (id) => {
    // 1. Set up: a village with nothing begun
    const none = saveOf()

    // 2. Do one thing: look for what is new at each stage
    const looks = (['pegs', 'half', 'done'] as const).map(stage => added(saveOf({ plans: only(id, stage) }), none).join('\n'))

    // 3. Check: there is something to see every time, and never the same thing
    expect(looks.every(look => look !== '')).toBe(true)
    expect(new Set(looks).size).toBe(3)
  })

  it('paints every look there is, by day and as a light', () => {
    // 1. Set up: all twelve at every stage
    const saves = (['pegs', 'half', 'done'] as const).map(stage => saveOf({ plans: Object.assign({}, ...plans.map(({ id }) => only(id, stage))) }))
    const mine = saves.flatMap(save => EVERY_ROOM.flatMap(room => places[room].sprites.filter(({ name }) => name.startsWith('plan')).map(sprite => ({ sprite, look: sprite.now ? sprite.now(at(save)) : 'plain' })))).filter(({ look }) => look !== null)

    // 2. Do one thing: paint them
    const sizes = mine.map(({ sprite: { looks }, look }) => typeof looks === 'function' ? looks(look!) : looks[look!]!()).map(({ width, height }) => width * height)

    // 3. Check: dozens of them, and not one is nothing
    expect(sizes.length).toBeGreaterThan(40)
    expect(Math.min(...sizes)).toBeGreaterThan(0)
  })

  it('leaves the village alone until the morning after the light', () => {
    // 1. Set up: the evening the light comes back, and the next morning
    const [evening, morning] = [45, 46].map(day => saveOf({ day }))

    // 2. Do one thing: look for anything to do with the plans on each
    const found = [evening!, morning!].map(save => seenIn(save).filter(line => / plans?-/.test(line)))

    // 3. Check: nothing, and then a board and a bare plinth
    expect(found).toEqual([[], ['post-office plans-board 0', 'harbour plan-plinth empty']])
  })

  it('has one tram at a time, whatever she is wearing', () => {
    // 1. Set up: her coat not begun, half on and all on
    const saves = [saveOf(), saveOf({ plans: only('coat', 'half') }), saveOf({ plans: only('coat', 'done') })]

    // 2. Do one thing: look for her in the street
    const trams = saves.map(save => seenIn(save, true).filter(line => /^street (?:plan-)?tram /.test(line)))

    // 3. Check: the old one, and then the new one, and never both
    expect(trams).toEqual([['street tram mended'], ['street plan-tram mended/half'], ['street plan-tram mended/done']])
  })
})

describe('what goes on at them once they are up', () => {
  /** The looks of one of them over a whole year, at ten and at half past two. */
  const looksOf = (room: RoomId, name: string, plan: PlanId) => new Set(Array.from({ length: 168 }, (_, half) => {
    const save = saveOf({ day: 60 + Math.floor(half / 2), minute: half % 2 ? 870 : 600, plans: only(plan, 'done') })
    return places[room].sprites.find(sprite => sprite.name === name)!.now!(at(save))
  }))

  it('has all six of the crowd on the bench and under the roof by turns, and nobody at all some of the time', () => {
    // 1. Set up: the two of them, built

    // 2. Do one thing: look at each of them twice a day for a year
    const [bench, roof] = [looksOf('harbour', 'plan-bench', 'bench'), looksOf('street', 'plan-roof', 'roof')]

    // 3. Check: empty, and with each of the six
    expect([...bench].toSorted()).toEqual(['done', ...[0, 1, 2, 3, 4, 5].map(who => `taken/${who}`)])
    expect([...roof].toSorted()).toEqual(['done', ...[0, 1, 2, 3, 4, 5].map(who => `done/${who}`)])
  })

  it.each([['bandstand', 'pier', 'stars'], ['path', 'observatory', 'bell'], ['small-village', 'street', 'sea']] as const)('draws what you said about it: %s', (id, room, turn) => {
    // 1. Set up: it is done, with an answer and without
    const plan = only(id, 'done')
    const saves = [saveOf({ plans: plan }), saveOf({ plans: { [id]: { ...plan[id]!, turn } } })]
    const sprite = places[room].sprites.find(({ name }) => name === `plan-${id}`)!

    // 2. Do one thing: see how it is drawn in the village and on the board
    const looks = saves.map(save => sprite.now!(at(save)))

    // 3. Check: your answer is in the one, and not in the other
    expect(looks[1]).toContain(turn)
    expect(looks[0]).not.toContain(turn)
  })
})

describe('the village, very small', () => {
  it('has a drawing of its own for every place that can be finished', () => {
    // 1. Set up: everywhere there is a tiny one of
    const names = tinyPlaces.map(({ id }) => id)

    // 2. Do one thing: look for one with nothing drawn for it
    const missing = names.filter(name => !drawnTiny.includes(name))

    // 3. Check: there is none. A new village or chapter wants a line in `art/plans/tiny.ts`
    expect(missing).toEqual([])
  })
})

describe('the footpath over the hill', () => {
  it('takes you there while you hold the button, and does not bring you straight back', () => {
    // 1. Set up: the end of the path at the allotments, with it built
    const session = gameWith(winterSave([], { plans: only('path', 'done') }), { room: 'allotments', at: { x: 37, y: 22 }, facing: 'right' })
    const walk = (seconds: number) => {
      for (let frame = 0; frame < seconds * 20; frame++)
        session.tick(1 / 20)
      return session.getShown().room
    }

    // 2. Do one thing: hold right for a good while, and then let go and press it again
    session.hold('test', 'right')
    const held = walk(5)
    session.hold('test', null)
    walk(0.2)
    session.hold('test', 'right')
    const again = walk(1.5)

    // 3. Check: on the hill for as long as it was held, and back when it was pressed again
    expect([held, again]).toEqual(['observatory', 'allotments'])
  })
})

describe('the bandstand', () => {
  it('has a tune of its own on its evenings, and the pier’s the rest of the time', () => {
    // 1. Set up: a dry evening for the band, on the pier, just before they start
    const day = Array.from({ length: 60 }, (_, later) => 57 + later).find(one => band.days.includes(dayName(one)) && weatherOn(saveOf({ day: one })) === 'dry')!
    const session = gameWith(winterSave([], { day, minute: band.from - 1, plans: only('bandstand', 'done') }), { room: 'pier', at: { x: 48, y: 9 }, facing: 'right' })
    const heard: boolean[] = []
    let shown = session.getShown()
    let tell = () => {}
    hear({ getShown: () => shown, subscribe: (listener) => {
      tell = listener
      return () => {}
    } }, { setPlace: (_room, _area, _sky, isBandOn = false) => void heard.push(isBandOn), setHum: () => {}, play: () => {}, speak: () => {}, playEnding: () => {} })

    // 2. Do one thing: stand there until they have started, and then until they have packed up
    for (const minute of [band.from, band.from + 1, band.until]) {
      shown = { ...shown, save: { ...shown.save, minute } }
      tell()
    }

    // 3. Check: the pier, the band, and the pier, and nobody told twice
    expect(heard).toEqual([false, true, false])
  })
})
