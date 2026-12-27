import type { Mistake, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { THINGS } from '../src/games/apart'
import { isFree } from '../src/places/looking'
import { ROOM_OF } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { guide } from '../src/play/guide'
import { labelFor, press } from '../src/play/press'
import { playScene } from '../src/play/scenes'
import { isOnlyKerbDay, sleepsInUntil } from '../src/play/sleeping-in'
import { whatsOn } from '../src/play/whats-on'
import { doorOnDay, putRight, workOut } from '../src/rules/kerb'
import { isNeatJob, whatShows } from '../src/rules/neat'
import { layOut, withSpareSquares } from '../src/rules/plates'
import { finishStep, questOf } from '../src/rules/quests'
import { decodeSave, newSave } from '../src/rules/save'
import { houseSteps, isPutRight, rewarded, tallyOf } from '../src/rules/sets'
import { village } from '../src/rules/village'
import { villages } from '../src/rules/villages'
import { scenes } from '../src/story/scenes'
import * as told from '../src/story/told'
import { nothingLeft, quiet } from './quiet-village'
import { downTheLine, everywhere, fitted, kerbOver, plenty, printers, questsOver, saveWith } from './save-with'

/** Kerb day, the bench and the jar, beside everything else there is: your shelf, side quests, Much Rattling, the stall and the bed. */

const jar: Save['apart'] = { ...kerbOver, jar: 3 }
const RATTLING = villages[0]!
const thingOf = (part: string) => rooms[ROOM_OF[part]!].things.find(({ use }) => use.kind === 'part' && use.part === part)!
/** Something wrong with it that you can see, a week after it went in, and everything else as it should be. */
function wrongWith(part: string, how: Mistake | 'droops'): Save {
  const [quest, one] = [questOf(village, part), fitted(part)[part]!]
  return saveWith({
    day: 30,
    hasTicket: true,
    open: everywhere,
    quests: questsOver,
    fitted: { ...fitted('gate-handle', ...downTheLine), [part]: how === 'droops' ? { ...one, plastic: one.plastic === 'PLA' ? 'PETG' : 'PLA' } : { ...one, mistake: how } },
    cracks: how === 'droops' ? [{ part, day: 33, since: 28 }] : [],
    apart: jar,
    ...(quest ? { seen: [`quest-${quest.id}`] } : {}),
  })
}

describe('one from the jar, for everybody', () => {
  it.each([
    ['a side quest’s', 'table-foot', 'droops'],
    ['a side quest’s with a screw in it', 'book-rings', 'too-tight'],
    ['your own', 'landing-lamp', 'droops'],
    ['Much Rattling’s', 'lamp-post-collar', 'droops'],
    ['Much Rattling’s', 'teapot-lid-ring', 'too-loose'],
    ['Nether Creak’s', 'oar-collar', 'too-tight'],
    ['Nether Creak’s', 'ferry-winder', 'droops'],
  ] as const)('puts %s right with one press of A: %s, which %s', (_, part, how) => {
    // 1. Set up: it is in, and you can see what is wrong with it, with three in the jar
    const save = wrongWith(part, how)
    const target = { thing: thingOf(part) }

    // 2. Do one thing: press A on it
    const label = labelFor(village, save, target)
    const after = press(village, save, target, 0.5).save

    // 3. Check: the button said so, nothing shows any more, and two are left. The next press only looks at it
    expect(label).toMatch(/^Put .* right$/)
    expect([whatShows(village, save, part), whatShows(village, after, part), after.apart.jar]).toEqual([how, null, 2])
    expect(labelFor(village, after, target)).not.toMatch(/right$/)
  })

  it.each([
    ['a gear that is in backwards', 'drum-gears', 'backwards'],
    ['a gear that is in backwards, down the line', 'loom', 'backwards'],
    ['one that snapped', 'sledge-runner', 'snapped'],
    ['one with a corner sticking out', 'platform-letters', 'sticks-out'],
    ['one with a corner sticking out, among the sixty', 'radio-knob', 'sticks-out'],
  ] as const)('is not offered for %s', (_, part, how) => {
    // 1. Set up: something no screw would cure, with three in the jar
    const save = wrongWith(part, how)
    const target = { thing: thingOf(part) }

    // 2. Do one thing: press A on it, and try the jar as well
    const [pressed, tried] = [press(village, save, target, 0.5).save, putRight(village, save, part)]

    // 3. Check: it was never offered, and there are still three
    expect(labelFor(village, save, target)).not.toMatch(/^Put /)
    expect([pressed.apart.jar, tried]).toEqual([3, save])
  })

  it('stops a gear drooping, and leaves it in backwards if it was', () => {
    // 1. Set up: gears in the wrong plastic and the wrong way round
    const save = wrongWith('drum-gears', 'droops')
    const both = { ...save, fitted: { ...save.fitted, 'drum-gears': { ...save.fitted['drum-gears']!, mistake: 'backwards' as const } } }

    // 2. Do one thing: use one from the jar
    const after = putRight(village, both, 'drum-gears')

    // 3. Check: it is only backwards now, and nobody offers to waste another on it
    expect([whatShows(village, both, 'drum-gears'), whatShows(village, after, 'drum-gears')]).toEqual(['droops', 'backwards'])
    expect(putRight(village, after, 'drum-gears')).toBe(after)
  })

  it.each([
    [villages[0]!, 'lamp-post-collar'],
    [villages[1]!, 'mill-wheel'],
  ])('counts as put right, so the last thing drooping in $name brings what the village gives you', (place, part) => {
    // 1. Set up: all eleven are in, and one of them droops
    const save = wrongWith(part, 'droops')

    // 2. Do one thing: use one from the jar
    const after = putRight(village, save, part)

    // 3. Check: ten and then eleven, the table in the lane or the wire from the mill is yours, and the hook is no brighter for it
    expect([save, after].map(now => tallyOf(village, now, place.id).done)).toEqual([10, 11])
    expect([save, after].map(now => now.rewards.includes(place.gives.reward))).toEqual([false, true])
    expect(isNeatJob(village, after, part)).toBe(false)
  })

  it('is remembered when the game is closed, and forgotten when another goes in', () => {
    // 1. Set up: a drooping foot that has been steadied, and then another in the wrong plastic to go where it was
    const steady = putRight(village, wrongWith('table-foot', 'droops'), 'table-foot')
    const { plastic } = steady.fitted['table-foot']!
    const again = { ...steady, asked: ['table-foot'], carrying: [{ part: 'table-foot', plastic }] }

    // 2. Do one thing: open the saved game, and fit the other one
    const read = decodeSave(village, JSON.parse(JSON.stringify(steady)))
    const after = press(village, again, { thing: thingOf('table-foot') }, 0.5).save

    // 3. Check: still right in the one, and on its way to drooping in the other
    expect(read.ok && isPutRight(village, read.value, 'table-foot')).toBe(true)
    expect([isPutRight(village, after, 'table-foot'), after.cracks.length]).toEqual([false, 1])
  })
})

describe('what you know how to print', () => {
  it('is one list, in the order you earned it, with nothing in it twice', () => {
    // 1. Set up: a toaster in bits, a side quest with one step to go, both villages mended, and the housewarming to come
    const [toaster] = THINGS
    const quest = village.quests.list.find(({ gives }) => 'design' in gives)!
    const start = saveWith({
      open: everywhere,
      fitted: fitted(...downTheLine),
      apart: { ...newSave(1).apart, taken: [toaster!.id], off: toaster!.pieces.map(({ id }) => id) },
      quests: { [quest.id]: { step: quest.steps.length - 1, day: 1, answer: quest.answers![0]! } },
    })
    const party = scenes.find(({ designs }) => designs)!

    // 2. Do one thing: earn every one of them, and go to every one of them a second time
    const taken = workOut(start, toaster!.failed.how)
    const thanked = finishStep(village, taken, quest.id)
    const visited = rewarded(village, thanked)
    const { save } = playScene(village, visited, party)
    const twice = playScene(village, rewarded(village, finishStep(village, workOut(save, toaster!.failed.how), quest.id)), party).save

    // 3. Check: one after another, and the second time gives nothing
    const design = 'design' in quest.gives ? quest.gives.design : ''
    const last = houseSteps.at(-1)!.designs!
    expect([...save.designs].sort()).toEqual([toaster!.design, design, ...villages.map(({ gives }) => gives.design), ...last].sort())
    expect([save.designs[0], save.designs.slice(-last.length)]).toEqual([toaster!.design, last])
    expect(twice.designs).toEqual(save.designs)
  })

  it('has no two people giving you the same drawing', () => {
    // 1. Set up: everywhere a drawing comes from
    const quests = village.quests.list.flatMap(({ gives }) => 'design' in gives ? [gives.design] : [])

    // 2. Do one thing: put them all in one list
    const all = [...THINGS.map(({ design }) => design), ...quests, ...villages.map(({ gives }) => gives.design), ...houseSteps.flatMap(({ designs = [] }) => designs)]

    // 3. Check: each is there once
    expect(new Set(all).size).toBe(all.length)
  })
})

describe('the bench in your room', () => {
  it('has room to stand in front of it, and in front of your shelf, with everything you can be given in there', () => {
    // 1. Set up: your room with the shelf, the bench and the cat in it
    const save = nothingLeft(52, [], { rewards: ['home-shelf'], apart: jar })
    const { bedroom } = rooms
    const [bench, shelf] = ['workbench', 'home-shelf'].map(id => bedroom.things.find(thing => thing.id === id)!)

    // 2. Do one thing: try the floor in front of the bench, and beside the shelf
    const front = bench!.at.map(({ x, y }) => ({ x, y: y + 1 }))
    const beside = shelf!.at.map(({ x, y }) => ({ x, y: y - 1 }))

    // 3. Check: all of it is clear, so neither is in the way of the other
    expect([...front, ...beside].every(at => isFree(bedroom, save, at, []))).toBe(true)
  })
})

describe('kerb day beside everything else', () => {
  const wednesday = (changes: Partial<Save> = {}) => nothingLeft(24, [], { apart: newSave(1).apart, ...changes })

  it('says nothing about it while you are down the line for the day', () => {
    // 1. Set up: a Wednesday with something outside a door at home, and nothing else to do
    const save = wednesday()

    // 2. Do one thing: look at today, and at the line at the bottom, at home and in Much Rattling
    const [home, away] = (['street', 'much-rattling'] as const).map(room => ({ today: whatsOn(village, save, save.day, room).map(({ kind }) => kind), line: guide(village, save, null, room).words }))

    // 3. Check: at home it is on both, and there on neither
    expect([home!.today.includes('kerb'), home!.line]).toEqual([true, `Kerb day: something’s ${doorOnDay(24).where}`])
    expect([away!.today.includes('kerb'), away!.line.includes('Kerb')]).toEqual([false, false])
  })

  it('comes after a parcel, and before somebody with a side quest to ask', () => {
    // 1. Set up: the same Wednesday, with a parcel on the step, and with everybody’s side quests still to come
    const parcel = wednesday({ deliveries: [{ id: 'parcel-1', day: 24, spools: { PLA: 1 } }] })
    const asking = wednesday({ quests: {} })

    // 2. Do one thing: ask what is next
    const lines = [parcel, asking].map(save => guide(village, save, null, 'street').words)

    // 3. Check: the parcel first, because it was paid for, and then the kerb, because a favour keeps
    expect(lines[0]).not.toContain('Kerb')
    expect(lines[1]).toContain('Kerb day')
  })

  it('is not “only kerb day” when somebody is filling the box for that day’s table', () => {
    // 1. Set up: the Tuesday before, with Bex and Dev, and with a plate laid out for the lane or not
    const tuesday = quiet(23, [], { place: 'works-1', printers: printers(5), spools: plenty, rewards: [RATTLING.gives.reward], fitted: { ...quiet(23).fitted, ...fitted(...downTheLine) }, apart: newSave(1).apart })
    const laid = layOut(village, tuesday, [withSpareSquares(village, tuesday, { plastic: 'PLA', kind: 'small', things: [] })])

    // 2. Do one thing: ask whether tomorrow is only kerb day
    const answers = [tuesday, laid].map(save => isOnlyKerbDay(village, save, 24))

    // 3. Check: only when there is nothing going to the table
    expect(laid.plates.length).toBeGreaterThan(0)
    expect(answers).toEqual([true, false])
  })

  it('says at bedtime that the rest of it will keep, when there is something else', () => {
    // 1. Set up: a Monday, with something due outside a door on Wednesday
    const monday = quiet(22, [], { apart: newSave(1).apart })
    const until = sleepsInUntil(village, monday)!

    // 2. Do one thing: say it on the bed, with nothing waiting and with something that can
    const said = [false, true].map(keeps => told.sleepInUntil(monday.day, until, keeps, isOnlyKerbDay(village, monday, until)))

    // 3. Check: the same day in both, and never that nobody needs anything when somebody does
    expect(said).toEqual(['Nobody needs anything. It’s kerb day on Wednesday. Sleep in until then?', 'It’ll all keep. It’s kerb day on Wednesday. Sleep in until then?'])
  })
})
