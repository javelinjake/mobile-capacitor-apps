import type { Save, SmallThing } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { EVENING_FROM, guide, lastHeard, messageWords, press, rooms, smallThings, smallThingToday, smallWords, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dayWords, picturesOn } from '@/features/notebook/day-words'
import { chapterNoises } from '@/game/chapter-noises'
import { drawSmall } from '@/lib/sound/small'
import { places } from '@/world/places'
import { KITCHEN, UP_TO_THE_RING, winterSave } from './after-the-light'
import { standInCanvas } from './canvas'
import { gameWith } from './page'
import { createRobot } from './robot'
import { peakOf } from './sound-studio'

beforeEach(() => standInCanvas())
afterEach(() => vi.restoreAllMocks())

const DAY = 71
const ALL_ANSWERED: Save['flashes'] = { letters: '', said: Object.fromEntries(Object.entries(messageWords).map(([id, { answers }]) => [id, { day: 50, answer: answers[0].words }])) }
/** Somebody long past the light, with nothing on but this. */
const withOne = ({ id, kind }: Pick<SmallThing, 'id' | 'kind'>, patch: Partial<Save> = {}) => winterSave(UP_TO_THE_RING, { seen: ['by-heart', 'merrin-comes-over'], flashes: ALL_ANSWERED, day: DAY, minute: kind === 'evening' ? EVENING_FROM : 660, small: { id, day: DAY, got: [], since: 0, came: { [id]: DAY }, done: {} }, ...patch })
const at = (save: Save): Moment => ({ save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } })
const shownIn = (save: Save) => Object.entries(places).flatMap(([room, { sprites }]) => sprites.filter(({ name }) => /^(?:blown|line|ice)-/.test(name)).map(sprite => ({ room, sprite, look: sprite.now!(at(save)) }))).filter(({ look }) => look !== null)

describe('a small thing, from January to March, by tapping', () => {
  it.each(smallThings.map(thing => [thing.id, thing] as const))('%s can be got to and done, from your own kitchen', (_, thing) => {
    // 1. Set up: somebody in the kitchen who only does what the line at the bottom says
    const session = gameWith(withOne(thing), KITCHEN)
    const robot = createRobot(session)
    robot.deal()
    const isDone = () => robot.save().small.done[thing.id] === DAY

    // 2. Do one thing: do what it says, until there is no more of it
    for (let turns = 0; turns < 12 && !isDone() && robot.save().day === DAY; turns++)
      robot.doSomething()

    // 3. Check: it is done, on the day, and nothing at the bottom says it still is not
    expect(isDone(), robot.diary.join('\n')).toBe(true)
    expect(smallThingToday(robot.save())).toBeNull()
    expect(guide(village, robot.save()).words).not.toBe(smallWords.hintFor(thing.id))
  }, 60_000)
})

describe('a rattle, by ear', () => {
  it('is quicker and louder the nearer you are, and only when you listen', () => {
    // 1. Set up: Pat’s, with something rattling and the clock to put your ear to
    const before = gameWith(withOne({ id: 'rattle-post', kind: 'rattle' }), KITCHEN).getShown().save
    const clock = rooms['post-office'].things.find(({ id }) => id === 'clock')!
    const saves = Array.from({ length: 30 }, (_, seed) => ({ ...before, seed }))

    // 2. Do one thing: listen to it, in thirty villages where it is not always the same thing
    const heard = saves.map((save) => {
      const after = press(village, save, { thing: clock }, 0).save
      return { how: lastHeard(after), noises: chapterNoises({ save, room: 'post-office' }, { save: after, room: 'post-office' }) }
    })

    // 3. Check: the sound goes with the words, nothing rattles once it is found, and near is quicker and louder than far
    expect(heard.map(({ noises }) => noises)).toEqual(heard.map(({ how }) => how ? [`rattle-${how}`] : []))
    expect(chapterNoises({ save: before, room: 'post-office' }, { save: before, room: 'post-office' })).toEqual([])
    const loud = ['rattle-far', 'rattle-nearer', 'rattle-close'].map(name => peakOf(drawSmall(name)))
    expect(loud).toEqual([...loud].sort((one, other) => one - other))
    expect(new Set(heard.map(({ how }) => how)).size).toBeGreaterThan(2)
  })
})

describe('how the small things are drawn', () => {
  it('shows what there is to do, only on its day, and never what is rattling', () => {
    // 1. Set up: a village with each of them on
    const saves = smallThings.map(thing => ({ kind: thing.kind, save: gameWith(withOne(thing)).getShown().save }))

    // 2. Do one thing: look for it, and the day after
    const seen = saves.map(({ kind, save }) => ({ kind, now: shownIn(save).length, after: shownIn({ ...save, day: DAY + 1 }).length }))

    // 3. Check: four things blown about, one with ice on, one tub, and nothing to give the other two away
    const HOW_MANY = { blown: 4, warm: 1, line: 1, evening: 0, rattle: 0 }
    expect(seen.map(({ now }) => now)).toEqual(seen.map(({ kind }) => HOW_MANY[kind]))
    expect(seen.every(({ after }) => after === 0)).toBe(true)
  })

  it('paints every one of them', () => {
    // 1. Set up: all there is to see over the forty
    const all = smallThings.flatMap(thing => shownIn(gameWith(withOne(thing)).getShown().save))

    // 2. Do one thing: paint it
    const sizes = all.map(({ sprite: { looks }, look }) => typeof looks === 'function' ? looks(look!) : looks[look!]!()).map(({ width, height }) => width * height)

    // 3. Check: not one is nothing
    expect(sizes.length).toBeGreaterThan(40)
    expect(Math.min(...sizes)).toBeGreaterThan(0)
  })
})

describe('a small thing on the calendar', () => {
  it('is said today, and then what you did, with a picture both times', () => {
    // 1. Set up: grit out on the high street, and the same day done
    const { save } = gameWith(withOne({ id: 'line-street', kind: 'line' })).getShown()
    const done: Save = { ...save, small: { ...save.small, done: { 'line-street': DAY } } }

    // 2. Do one thing: read the day in each
    const [before, after] = [save, done].map(one => dayWords(one, DAY).lines)

    // 3. Check: what there is to do, what you did, and the flask
    expect(before).toContain('The high street’s icy. There’s grit out.')
    expect(after).toContain('You gritted the high street.')
    expect([save, done].every(one => picturesOn(one, DAY).includes('small-thing'))).toBe(true)
  })
})
