import type { Neighbour } from '../src/places/looking'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { beside, isFree, ownTiles } from '../src/places/looking'
import { rooms } from '../src/places/rooms'
import { goesRound, landsProperly, takeTheFerry, windsItself } from '../src/play/ferry'
import { labelFor, press } from '../src/play/press'
import { sceneIn } from '../src/play/scenes'
import { isMillTurning } from '../src/rules/mill-power'
import { village } from '../src/rules/village'
import { arriving, partsOf, villageCalled } from '../src/rules/villages'
import { waysFrom } from '../src/rules/walk'
import { LONGEST_LINE } from '../src/story/types'
import { villageStories } from '../src/story/villages'
import { chatter, noFerry } from '../src/story/villages/nether-creak/ferry'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const CREAK = villageCalled('nether-creak')
const pond = rooms['nether-creak']
const [TO_THE_MILL, HOME] = ['off-the-ferry-mill', 'off-the-ferry-home']
const osk: Neighbour = { who: 'Osk', at: pond.spots.stage!.at }

/** A Tuesday down there, with everything at home done and these of theirs in. */
function there(parts: string[] = [], changes: Partial<Save> = {}): Save {
  return saveWith({ day: 60, minute: 10 * 60, open: everywhere, hasTicket: true, place: 'works-1', quests: questsOver, fitted: fitted(...village.parts.map(({ id }) => id), ...parts), seen: ['railcar-out', arriving('nether-creak')], ...changes })
}

describe('the ferry', () => {
  it('takes you over from either side while Osk is on the landing stage, and not when Osk has gone in', () => {
    // 1. Set up: an ordinary morning, with Osk by the boat, then with nobody there, then with Osk off counting frogs
    const save = there()
    const elsewhere: Neighbour = { who: 'Osk', at: pond.spots.counting!.at }

    // 2. Do one thing: ask to be taken over, both ways, and with nobody to take you
    const over = [TO_THE_MILL, HOME].map(to => takeTheFerry(village, save, to, [osk]).crosses)
    const alone = [[], [elsewhere]].map(people => takeTheFerry(village, save, TO_THE_MILL, people))

    // 3. Check: you are taken where you asked. Without Osk it says so, and nothing happens
    expect(over).toEqual([TO_THE_MILL, HOME])
    expect(alone.map(({ crosses, says, save: after }) => [crosses, says, after === save])).toEqual([[undefined, noFerry, true], [undefined, noFerry, true]])
  })

  it('goes by itself at any hour once the winder is in', () => {
    // 1. Set up: the winder in, and nobody about
    const save = there(['ferry-winder'])

    // 2. Do one thing: press A on it from the far side
    const thing = pond.things.find(({ id }) => id === 'ferry-back')!
    const [label, outcome] = [labelFor(village, save, { thing }), press(village, save, { thing }, 0)]

    // 3. Check: there is nobody to wave to, and it takes you
    expect([label, outcome.crosses]).toEqual(['Take the ferry', HOME])
    expect(windsItself(save)).toBe(true)
  })

  it('has something to say the first few times, once each, and is a quiet ferry after that', () => {
    // 1. Set up: your first morning there
    let save = there()
    const said: string[] = []

    // 2. Do one thing: go over and back twelve times
    for (let trip = 0; trip < 24; trip++) {
      const { save: after, says } = takeTheFerry(village, save, trip % 2 ? HOME : TO_THE_MILL, [osk])
      said.push(...says.map(({ words }) => words))
      save = after
    }

    // 3. Check: nothing twice, a few of them, and it all fits in the box
    expect(new Set(said).size).toBe(said.length)
    expect(said.length).toBeGreaterThan(4)
    expect([...chatter.flatMap(({ says }) => says), ...noFerry].filter(({ words }) => words.length > LONGEST_LINE)).toEqual([])
  })

  it('goes round in the middle until the oar has a collar, and stops short of the mill until the flag is up', () => {
    // 1. Set up: before anything, with the collar in, with the winder in and the collar not, with the flag just up, and once the two of them have spoken
    const saves = [there(), there(['oar-collar']), there(['ferry-winder']), there(CREAK.side), there(CREAK.side, { seen: ['the-other-bank'] })]

    // 2. Do one thing: ask how it goes
    const how = saves.map(save => [goesRound(save), landsProperly(save)])

    // 3. Check: a circle only while it is rowed without a collar, and the plank until there is a flag
    expect(how).toEqual([[true, false], [false, false], [false, false], [false, true], [false, true]])
  })

  it('is never the only way: everything on both banks can be walked to from the railcar', () => {
    // 1. Set up: a first morning, with nothing mended, from where the railcar puts you down
    const save = there()
    const ways = waysFrom(pond, tile => isFree(pond, save, tile, []), pond.entrances['off-the-railcar']!.at)

    // 2. Do one thing: look for a way to everything there is, and through both doors
    const things = pond.things.filter(thing => !beside(ways, ownTiles(pond, save, thing))).map(({ id }) => id)
    const doors = pond.doors.filter(({ at }) => !beside(ways, at)).map(({ name }) => name)

    // 3. Check: there is one, every time
    expect([things, doors]).toEqual([[], []])
  })
})

describe('the other bank', () => {
  it('brings Osk over the water the moment the flag is up, and not before', () => {
    // 1. Set up: the six, then two of the three, then the flag as well
    const saves = [CREAK.side.slice(0, 2), CREAK.side].map(side => there([...CREAK.jobs, ...side], { seen: [arriving('nether-creak'), 'railcar-out', 'about-a-gate'] }))

    // 2. Do one thing: see what is about to happen by the pond
    const due = saves.map(save => sceneIn(village, save, 'nether-creak'))

    // 3. Check: nothing, and then the three of them, with a line at the bottom so you cannot miss it
    expect(due.map(scene => scene?.id ?? null)).toEqual([null, 'the-other-bank'])
    expect([due[1]!.cast, due[1]!.leads !== undefined]).toEqual([['Osk', 'Perpetua', 'Jory'], true])
  })

  it('has Osk and Perpetua each say that it was them, in the same words', () => {
    // 1. Set up: everything Osk and Perpetua say to each other over the flag
    const { says } = villageStories['nether-creak'].scenes.find(({ id }) => id === 'the-other-bank')!

    // 2. Do one thing: read what each of them owns up to
    const sorry = says.filter(({ words }) => words === 'I think it might have been me.').map(({ who }) => who)

    // 3. Check: both of them, in the same words
    expect(sorry).toEqual(['Osk', 'Perpetua'])
  })
})

describe('the big wheel', () => {
  it('turns once all eleven are as they should be, and waits for one that is drooping', () => {
    // 1. Set up: all eleven in, and all eleven with the loom in the wrong plastic
    const done = there(partsOf(CREAK), { seen: [arriving('nether-creak'), 'railcar-out', 'about-a-gate', 'the-other-bank'] })
    const drooping = { ...done, fitted: { ...done.fitted, loom: { ...done.fitted.loom!, plastic: 'PLA' as const } } }

    // 2. Do one thing: see what is about to happen
    const due = [drooping, done].map(save => sceneIn(village, save, 'nether-creak')?.opens ?? null)

    // 3. Check: nothing until there is a new one in, and then the last scene
    expect(due).toEqual([null, { kind: 'finale', village: 'nether-creak' }])
  })
  it('goes round once everybody has seen it start, or by the next morning when something else is still not right', () => {
    // 1. Set up: no gear, the gear in today, the same once the last scene has been, and the morning after without one
    const inOn = (day: number, seen: string[] = []) => ({ fitted: { ...fitted('mill-wheel'), 'mill-wheel': { ...fitted('mill-wheel')['mill-wheel']!, day } }, day: 60, seen })
    const days = [{ ...inOn(60), fitted: {} }, inOn(60), inOn(60, ['nether-creak-mended']), inOn(59)]

    // 2. Do one thing: look at the wheel
    const turning = days.map(isMillTurning)

    // 3. Check: it never starts by itself, behind your back, on the day
    expect(turning).toEqual([false, false, true, true])
  })
})
