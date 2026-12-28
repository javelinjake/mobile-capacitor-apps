import type { RewardId, RoomId, Save } from '@ld/little-fixing-core'
import type { Shown } from '@/game/shown'
import { find, houseParts, PARTY, PARTY_ASKED, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { printingWords, takingsLines, worthKnowing } from '@/features/board/bedtime-words'
import { rowsUp } from '@/features/board/peg-rows'
import { pegStory, pegTitle } from '@/features/board/peg-words'
import { dayWords, picturesOn } from '@/features/notebook/day-words'
import { jobsIn } from '@/features/notebook/job-words'
import { spoolsIn } from '@/features/ordering/words'
import { houseNoises } from '@/game/house-noises'
import { newGame } from '@/game/store'
import { glowsNow, poseOf } from '@/world/cracked'
import { places } from '@/world/places'
import beforeAnyOfThis from './may.txt?raw'
import { mendedBut } from './play'

const { save: fresh } = newGame(1)
const gate: Save['fitted'] = { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } }
const saveWith = (patch: Partial<Save>): Save => ({ ...fresh, day: 4, fitted: gate, ...patch })
const inA = (room: Shown['room'], save: Save): Pick<Shown, 'room' | 'save'> => ({ room, save })

describe('your own house, by ear', () => {
  it('is what went, on the morning it goes', () => {
    // 1. Set up: asleep, and then awake with the kettle on your mind
    const [night, morning] = [saveWith({}), saveWith({ seen: ['heard-kettle-lid-knob'] })]

    // 2. Do one thing: wake up
    const heard = houseNoises(inA('bedroom', night), inA('bedroom', morning))

    // 3. Check: the lid, all the way from the kitchen
    expect(heard).toEqual(['kettle-rattle'])
  })

  it('is a broken thing every time you walk in on it, and never two at once', () => {
    // 1. Set up: a day when the kettle, the front door, the curtain and the plug are all wrong
    const save = saveWith({ day: 30 })

    // 2. Do one thing: go down to the kitchen, then stay in it, then go up to the bathroom, and back to bed
    const heard = [['bedroom', 'kitchen'], ['kitchen', 'kitchen'], ['kitchen', 'bathroom'], ['bathroom', 'bedroom']].map(([from, to]) => houseNoises(inA(from as Shown['room'], save), inA(to as Shown['room'], save)))

    // 3. Check: the kettle, nothing, a drip, and nothing from a curtain, which only fell once
    expect(heard).toEqual([['kettle-rattle'], [], ['drip'], []])
  })

  it('is the way it should be, as each of the eight goes in', () => {
    // 1. Set up: every one of them broken
    const parts = houseParts(village).map(({ id }) => id)
    const save = saveWith({ day: 50 })

    // 2. Do one thing: put each of them in
    const heard = parts.flatMap(id => houseNoises(inA('kitchen', save), inA('kitchen', { ...save, fitted: { ...gate, [id]: { day: 50, plastic: 'PLA', pieces: 2 } } })))

    // 3. Check: eight different sounds, with the kettle singing and the cat coming in among them
    expect(new Set(heard).size).toBe(8)
    expect(heard).toEqual(expect.arrayContaining(['kettle-sings', 'bath-fills', 'cat', 'airer-rises']))
  })

  it('drips again once a plug in the wrong plastic has cracked, and fills again with a new one', () => {
    // 1. Set up: a plug that works, the same one cracked, and a new one in the right plastic
    const plug = (plastic: 'PLA' | 'TPU'): Save['fitted'] => ({ 'bath-plug': { day: 30, plastic, pieces: 1 }, 'kettle-lid-knob': { day: 30, plastic: 'PETG', pieces: 1 } })
    const [works, cracked, mended] = [saveWith({ day: 34, fitted: plug('PLA') }), saveWith({ day: 34, fitted: plug('PLA'), asked: ['bath-plug'] }), saveWith({ day: 34, fitted: plug('TPU') })]

    // 2. Do one thing: walk in on each of the first two, and put the new one in
    const heard = [
      houseNoises(inA('bedroom', works), inA('bathroom', works)),
      houseNoises(inA('bedroom', cracked), inA('bathroom', cracked)),
      houseNoises(inA('bathroom', cracked), inA('bathroom', mended)),
    ]

    // 3. Check: nothing, a drip, and a bath
    expect(heard).toEqual([[], ['drip'], ['bath-fills']])
  })
})

describe('your own house, in the first month', () => {
  const lamplit = { now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } }
  /** Every single thing you would see in your rooms and your garden, by the names in the list of how May has always been painted. */
  const inSight = (save: Save) => (['bedroom', 'bathroom', 'kitchen', 'garden'] as const).flatMap(room => places[room].sprites.filter(sprite => poseOf(sprite, { ...lamplit, save })).map(({ name }) => `${room} ${name}`))

  it('has nothing in it that was not there before, until the kettle goes on the third day', () => {
    // 1. Set up: the list of what was drawn before any of this, and the first two days with all four jobs done
    const before = beforeAnyOfThis.split('\n').map(line => line.slice(0, line.lastIndexOf(' ')))
    const four = Object.fromEntries(['gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket'].map(id => [id, { day: 1, plastic: find(village, id).plastic, pieces: 1 }]))
    const days = [saveWith({ day: 1, fitted: {} }), saveWith({ day: 1, fitted: four }), saveWith({ day: 2, fitted: four }), saveWith({ day: 3, fitted: four }), saveWith({ day: 8, fitted: four })]

    // 2. Do one thing: look round for anything that is not on it
    const extra = days.map(save => inSight(save).filter(name => !before.includes(name)))

    // 3. Check: nothing, then a kettle, and by June it is all out of its boxes
    expect(extra.slice(0, 3)).toEqual([[], [], []])
    expect(extra[3]).toEqual(['kitchen kettle-lid'])
    expect(extra[4]).toEqual(expect.arrayContaining(['kitchen airer', 'kitchen ironing-board', 'bathroom airing-cupboard']))
  })
})

describe('your own house, by lamplight', () => {
  it('has no light on the landing until the lamp is whole, and none again if it cracks', () => {
    // 1. Set up: before it is mended, after, and once a lamp mended in the wrong plastic has given way
    const lamp = (plastic: 'PLA' | 'ASA'): Save['fitted'] => ({ ...gate, 'landing-lamp': { day: 50, plastic, pieces: 1 } })
    const right = find(village, 'landing-lamp').plastic as 'PLA'
    const saves = [saveWith({ day: 50 }), saveWith({ day: 60, fitted: lamp(right) }), saveWith({ day: 60, fitted: lamp('ASA'), asked: ['landing-lamp'] })]

    // 2. Do one thing: count the pools of light in your room
    const pools = saves.map(save => glowsNow(places.bedroom, save).length)

    // 3. Check: one more for the lamp, and only while there is a lamp
    expect(pools).toEqual([2, 3, 2])
  })

  it('has the kitchen lit up for the housewarming, and as it was in the morning', () => {
    // 1. Set up: the evening everybody comes, before and after six, and the evening after
    const party = { day: 60, rewards: ['housewarming'], seen: [PARTY_ASKED] }
    const saves = [saveWith({ ...party, minute: 17 * 60 }), saveWith({ ...party, minute: 19 * 60 }), saveWith({ ...party, day: 61, minute: 19 * 60, seen: [PARTY_ASKED, PARTY, 'housewarming-over'] })]

    // 2. Do one thing: count the pools of light in the kitchen
    const pools = saves.map(save => glowsNow(places.kitchen, save).length)

    // 3. Check: the lamp on the dresser, and that night the lanterns as well
    expect(pools).toEqual([1, 3, 1])
  })
})

describe('your own house, in words', () => {
  it('is in the notebook as something nobody asked for', () => {
    // 1. Set up: the kettle is in the notebook, and so is something of Len’s
    const save = saveWith({ asked: ['kettle-lid-knob', 'radio-knob'] })

    // 2. Do one thing: read who each is for
    const { jobs } = jobsIn(village, { save, goal: '', following: null })

    // 3. Check: nobody’s face on yours
    expect(jobs.map(({ who, title }) => [who, title])).toEqual([[null, 'At home: kettle lid knob'], ['Len', expect.stringMatching(/^Len: /)]])
  })

  it('has a row of its own on the pegboard once there is something to go on it', () => {
    // 1. Set up: a save before anything went wrong, one with the kettle in the notebook, and one with it mended
    const mended = saveWith({ fitted: { ...gate, 'kettle-lid-knob': { day: 3, plastic: 'PETG', pieces: 1 } } })
    const saves = [saveWith({}), saveWith({ asked: ['kettle-lid-knob'] }), mended]

    // 2. Do one thing: look at which rows are up in each
    const rows = saves.map(save => rowsUp(save).map(({ name }) => name))

    // 3. Check: none, then yours, and its hooks say whose house it is and never what is to come
    expect(rows).toEqual([[], ['The rest of your house'], ['The rest of your house']])
    expect(pegStory(mended, find(village, 'kettle-lid-knob'))).toMatch(/^For your own house, on /)
    expect(pegTitle(mended, find(village, 'landing-lamp'))).toBe('The rest of your house, hook 8')
    expect(pegStory(mended, find(village, 'landing-lamp'))).toBe('An empty hook. Something at home hasn’t come off in your hand yet. Give it time.')
  })

  it('goes into the airing cupboard, and a spool in a parcel says so', () => {
    // 1. Set up: a spool of PLA
    const parcel = { spools: { PLA: 1 } }

    // 2. Do one thing: read it without the cupboard and with it
    const prints = [[], ['airing-cupboard']].map(rewards => spoolsIn(village, { rewards }, parcel)[0]!.prints)

    // 3. Check: nine, and then eleven
    expect(prints).toEqual([9, 11])
  })
})

describe('what you are given', () => {
  const noon = { now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }
  const seenIn = (room: RoomId, save: Save) => places[room].sprites.filter(sprite => poseOf(sprite, { ...noon, save })).map(({ name }) => name)

  it('is there to be seen in the place it is about, and was not there before', () => {
    // 1. Set up: everything mended in July, and each reward with something of its own to look at
    const save = saveWith({ day: 60, fitted: mendedBut() })
    const about: [RewardId, RoomId, string][] = [
      ['home-shelf', 'bedroom', 'home-shelf'],
      ['pats-window', 'street', 'good-window'],
      ['maize', 'allotments', 'maize'],
      ['painted-sign', 'pier', 'stall-sign'],
      ['window-seat', 'railcar', 'taken'],
    ]

    // 2. Do one thing: look round the place without it and with it
    const changes = about.map(([reward, room]) => {
      const before = seenIn(room, save)
      return seenIn(room, { ...save, rewards: [reward] }).filter(name => !before.includes(name))
    })

    // 3. Check: just the one new thing in each
    expect(changes).toEqual(about.map(([,, name]) => [name]))
  })
})

describe('what somebody does for you every week', () => {
  const save = saveWith({ day: 7, rewards: ['maize', 'night-boats'] })

  it('is on its day in the calendar, with a picture', () => {
    // 1. Set up: Sunday, with Fitz’s maize on a Monday and a night boat on a Friday
    const [monday, friday] = [8, 12]

    // 2. Do one thing: look at both days
    const days = [monday, friday].map(day => [dayWords(save, day).lines.join(' '), picturesOn(save, day)] as const)

    // 3. Check: who, what and a picture of it
    expect(days[0]![0]).toContain('Fitz leaves you a spool of PLA')
    expect(days[0]![1]).toContain('maize')
    expect(days[1]![0]).toContain('A night boat puts in')
    expect(days[1]![1]).toContain('night-boats')
  })

  it('is worth knowing the night before', () => {
    // 1. Set up: the same Sunday, late
    const late = { ...save, minute: 22 * 60 }

    // 2. Do one thing: read what there is to know before the light goes out
    const words = worthKnowing(late)

    // 3. Check: Fitz is coming
    expect(words).toContain('Tomorrow’s Monday, so Fitz will leave you a spool.')
  })

  it('says so on the evening Pat’s window runs out of things to sell, and only then', () => {
    // 1. Set up: dragon eggs in the window, and a morning when one went. There is one left, or there are none, or they ran out the day before
    const sold: Save['today'] = [{ what: 'window', count: 1, money: 24 }]
    const wednesday = { ...save, day: 9, minute: 22 * 60, rewards: ['pats-window'], patsWindow: ['dragon-eggs', null, null], today: sold }
    const evenings: Save[] = [{ ...wednesday, stock: { 'dragon-eggs': 1 } }, { ...wednesday, stock: { 'gate-handle': 2 } }, { ...wednesday, stock: {}, today: [] }]

    // 2. Do one thing: read what there is to know at bedtime
    const isSaid = evenings.map(evening => worthKnowing(evening).some(words => words.startsWith('Nothing will go from Pat’s window')))

    // 3. Check: once, on the day
    expect(isSaid).toEqual([false, true, false])
  })

  it('is a line of its own in the day’s money, for Pat’s window', () => {
    // 1. Set up: three things went from it overnight
    const today: Save['today'] = [{ what: 'window', count: 3, money: 14 }]

    // 2. Do one thing: read the money
    const lines = takingsLines({ today })

    // 3. Check: how many, where from and how much
    expect(lines).toEqual([{ words: '3 sold in Pat’s window', money: '+£14', isOut: false }])
  })
})

describe('the end of the day', () => {
  it('has two pieces of the lens as two pieces, and says so kindly when nothing went off the stall', () => {
    // 1. Set up: a piece on each of two printers, on its own and with a gate handle on a third, and an evening when nobody bought anything
    const piece = { part: 'lens-gear', plastic: 'Nylon' as const, left: 60, takes: 60 }
    const two = saveWith({ day: 48, minute: 21 * 60, printers: [1, 2].map(id => ({ id: `printer-${id}`, kind: 'large' as const, job: piece })) })
    const three = { ...two, printers: [...two.printers, { id: 'printer-3', kind: 'small' as const, job: { part: 'gate-handle', plastic: 'PETG' as const, left: 60, takes: 60, for: 'stall' } }] }

    // 2. Do one thing: read what will be ready, and the money
    const words = [two, three].map(printingWords)
    const lines = takingsLines({ today: [{ what: 'stall', count: 0, money: 0 }] })

    // 3. Check: “the next piece” is never said twice, and nobody is thanked for nothing
    expect(words).toEqual(['The next two pieces will be ready when you wake.', 'The next two pieces and 1 other will be ready when you wake.'])
    expect(lines).toEqual([{ words: 'Nothing sold on the stall', money: 'never mind', isOut: false }])
  })
})

describe('the housewarming', () => {
  /** A Tuesday with nothing else on it, and Bex has asked everybody. */
  const asked = saveWith({ day: 9, rewards: ['housewarming'], seen: [PARTY_ASKED] })

  it('is on the calendar for tonight, and off it once you have been', () => {
    // 1. Set up: the day she asks them, and the same day afterwards
    const saves = [asked, { ...asked, seen: [PARTY_ASKED, PARTY] }]

    // 2. Do one thing: look at today
    const today = saves.map(save => dayWords(save, 9).lines.some(line => line.startsWith('Everybody’s coming round to yours, from 6:00pm')))

    // 3. Check: there, and then not
    expect(today).toEqual([true, false])
  })

  it('is mentioned if you go to bed before it, and there is no harm in going', () => {
    // 1. Set up: five o’clock, and then seven, with everybody downstairs
    const at = (minute: number) => worthKnowing({ ...asked, minute })[0]

    // 2. Do one thing: get into bed at each
    const words = [17 * 60, 19 * 60].map(at)

    // 3. Check: that they are coming, that they are here, and that they will come again
    expect(words).toEqual([
      'Everybody’s coming round at 6:00pm. If you’d sooner sleep, they’ll come another evening.',
      'They’re all downstairs. If you’d sooner sleep, they’ll come another evening.',
    ])
  })
})
