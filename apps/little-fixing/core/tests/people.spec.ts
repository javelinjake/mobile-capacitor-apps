import type { RoomId } from '../src/places/types'
import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { isThere } from '../src/places/looking'
import { whereIs, whoIsIn } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { talkTo } from '../src/play/talk'
import { village } from '../src/rules/village'
import { idle } from '../src/story/people'
import { scenes } from '../src/story/scenes'
import { isMusicOut } from '../src/story/when'
import { everywhere, fitted, printers, saveWith } from './save-with'

const allParts = village.parts.map(({ id }) => id)
const allBut = (...parts: string[]) => fitted(...allParts.filter(id => !parts.includes(id)))
const everySceneBut = (...unseen: string[]) => scenes.map(({ id }) => id).filter(id => !unseen.includes(id))
/** Everything is mended but these, and every scene has played but those. */
function nearlyDone(parts: string[], unseen: string[], changes: Partial<Save> = {}) {
  return saveWith({ day: 30, open: everywhere, hasTicket: true, place: 'works-2', fitted: allBut(...parts), seen: everySceneBut(...unseen), ...changes })
}
const roomOf = (save: Save, who: Who, here?: RoomId) => whereIs(village, save, who, here)?.room ?? null

describe('somebody wanted in two places at once', () => {
  it('is Bex, who is at the works door for her name, though the drawing is waiting at home', () => {
    // 1. Set up: all four quarters of the drawing are in, and the crank for the works door is in your hands
    const save = nearlyDone(['works-door-crank'], ['the-drawing'], { asked: ['works-door-crank'], carrying: [{ part: 'works-door-crank', plastic: 'Nylon' }] })

    // 2. Do one thing: look for her from the station, from the kitchen, and from nowhere special
    const found = [roomOf(save, 'Bex', 'station'), roomOf(save, 'Bex', 'kitchen'), roomOf(save, 'Bex')]

    // 3. Check: she is wherever you are, and the scene comes first if you are at neither
    expect(found).toEqual(['station', 'kitchen', 'kitchen'])
    expect(whoIsIn(village, save, 'station').map(({ who }) => who)).toContain('Bex')
  })

  it('is Bex, who follows you into the dome with the catch for her skylight still in your hands', () => {
    // 1. Set up: Ida is about to be met, and the skylight is still to do
    const save = nearlyDone(['skylight-catch'], ['meeting-ida'], { asked: ['skylight-catch'], carrying: [{ part: 'skylight-catch', plastic: 'ASA' }] })

    // 2. Do one thing: look for her from the dome and from the works
    const found = [roomOf(save, 'Bex', 'dome'), roomOf(save, 'Bex', 'works')]

    // 3. Check: she is there to say what she says about the telescope, and there for her skylight
    expect(found).toEqual(['dome', 'works'])
  })
})

describe('somebody nobody could find', () => {
  it('is Wren, asleep, from when the digger’s wheel is on its way until the next morning', () => {
    // 1. Set up: the wheel in your hands, just fitted, the day after, and a new one long after the first
    const digger = { asked: ['digger-wheel'], carrying: [{ part: 'digger-wheel', plastic: 'TPU' as const }] }
    const wheel = (day: number) => ({ 'digger-wheel': { day, plastic: 'TPU' as const, pieces: 1 } })
    const early = { day: 3, minute: 660, fitted: fitted('gate-handle') }
    const saves = [
      saveWith({ ...early, ...digger }),
      saveWith({ ...early, fitted: { ...early.fitted, ...wheel(3) } }),
      saveWith({ ...early, day: 4, fitted: { ...early.fitted, ...wheel(3) } }),
      saveWith({ ...early, ...digger, day: 9, fitted: { ...early.fitted, ...wheel(3) } }),
    ]

    // 2. Do one thing: look for her each time, at 11 in the morning
    const found = saves.map(save => roomOf(save, 'Wren'))

    // 3. Check: nowhere, nowhere, and then up and about, whatever is mended again later
    expect(found).toEqual([null, null, 'street', 'street'])
  })

  it('is in bed with the digger for the rest of that day, and it is back on the mat in the morning', () => {
    // 1. Set up: on the way with the wheel, just after it goes in, and the day after
    const start = { minute: 660, fitted: fitted('gate-handle') }
    const saves = [
      saveWith({ ...start, day: 3, asked: ['digger-wheel'], carrying: [{ part: 'digger-wheel', plastic: 'TPU' }] }),
      saveWith({ ...start, day: 3, fitted: { ...start.fitted, 'digger-wheel': { day: 3, plastic: 'TPU', pieces: 1 } } }),
      saveWith({ ...start, day: 4, fitted: { ...start.fitted, 'digger-wheel': { day: 3, plastic: 'TPU', pieces: 1 } } }),
    ]

    // 2. Do one thing: see what there is on the mat and at the bed
    const found = saves.map(save => ['digger-wheel', 'tea-towel', 'wrens-bed', 'wren-asleep', 'wren-and-digger'].filter(id => rooms.flats.things.some(thing => thing.id === id && isThere(save, thing))))

    // 3. Check: the digger and Wren, then a tea towel and Wren, then the digger and an empty bed
    expect(found).toEqual([['digger-wheel', 'wren-asleep'], ['tea-towel', 'wren-and-digger'], ['digger-wheel', 'wrens-bed']])
  })

  it('is still Wren when the scarecrow wants her, because she would get up for that', () => {
    // 1. Set up: the wheel went on today, and the scarecrow’s hand is in yours
    const save = saveWith({
      day: 3,
      open: everywhere,
      fitted: { ...fitted('gate-handle', 'vent-clips'), 'digger-wheel': { day: 3, plastic: 'TPU', pieces: 1 } },
      asked: ['scarecrow-hand'],
      carrying: [{ part: 'scarecrow-hand', plastic: 'PETG' }],
    })

    // 2. Do one thing: look for her
    const found = roomOf(save, 'Wren')

    // 3. Check: she is by the scarecrow
    expect(found).toBe('allotments')
  })

  it('is Wren again when all she could tell you is who Ida is, until you have met Ida', () => {
    // 1. Set up: November, when she could ask about the star map, and you have not been up the hill, and then you have
    const [before, after] = [['meeting-ida'], []].map(unseen => nearlyDone(['star-map-pins', 'dome-wheel', 'walking-stick-foot', 'lens-gear'], unseen, { day: 43, minute: 660 }))

    // 2. Do one thing: look for her both times
    const found = [roomOf(before!, 'Wren'), roomOf(after!, 'Wren')]

    // 3. Check: nowhere, and then by the sign
    expect(found).toEqual([null, 'street'])
  })
})

describe('somebody who goes where their words are', () => {
  it('is Dev, who does nights wherever your printers are', () => {
    // 1. Set up: nine at night with eight printers, in the shop and in the works, before he has asked to help
    const [shop, works] = (['shop', 'works-1'] as const).map(place => nearlyDone([], ['dev-joins'], { place, printers: printers(8), minute: 21 * 60 }))

    // 2. Do one thing: look for him in both
    const found = [shop!, works!].map(save => roomOf(save, 'Dev'))

    // 3. Check: the shop, and then the works, where his scene can play too
    expect(found).toEqual(['shop', 'works'])
    expect(scenes.find(({ id }) => id === 'dev-joins')!.rooms).toContain('works')
  })

  it('is whoever says "here" about something broken, from when they could ask until it is mended', () => {
    // 1. Set up: Bex could ask about the stall pegs at 9 in the morning, then she has, then they are in
    const save = nearlyDone(['stall-pegs'], [], { minute: 540 })
    const saves = [save, { ...save, asked: ['stall-pegs'] }, { ...save, fitted: allBut() }]

    // 2. Do one thing: look for her each time, and once more with her shelf to ask about first
    const found = [...saves, { ...save, fitted: allBut('stall-pegs', 'shelf-pegs') }].map(each => roomOf(each, 'Bex'))

    // 3. Check: on the pier with the awning, twice, at the till, and at the till for the shelf too
    expect(found).toEqual(['pier', 'pier', 'shop', 'shop'])
  })

  it('is Bex, behind the stall on a Saturday from when it opens until it shuts', () => {
    // 1. Set up: a Saturday in February, with nothing else on, and the Sunday after it, with everything mended, before five, at five,
    // just before ten and at ten
    const saves = [69, 70].flatMap(day => [16.9, 17, 21.9, 22].map(hour => nearlyDone([], [], { day, minute: hour * 60 })))

    // 2. Do one thing: look for her each time
    const found = saves.map(save => roomOf(save, 'Bex'))

    // 3. Check: on the pier for the stall, and home after it
    expect(found).toEqual(['shop', 'pier', 'pier', 'kitchen', 'shop', 'shop', 'kitchen', 'kitchen'])
  })

  it('is Bex, away from the Fete when the stall opens, and at the stall until the Longest Night does', () => {
    // 1. Set up: with everything mended, the Fete just before it closes and as it does, and the afternoon of the Longest Night an hour
    // before it opens and as it does
    const saves = [[20, 16.9], [20, 17], [55, 15], [55, 16]].map(([day, hour]) => nearlyDone([], [], { day, minute: hour! * 60 }))

    // 2. Do one thing: look for her each time
    const found = saves.map(save => roomOf(save, 'Bex'))

    // 3. Check: she is never at one while you are wanted at the other
    expect(found).toEqual(['street', 'pier', 'pier', 'street'])
  })

  it('is Joyce, three pots of tea into her stay when you bring the end caps', () => {
    // 1. Set up: 9 in the morning, without the caps and with them
    const save = nearlyDone(['bench-end-caps'], ['joyce-stays'], { minute: 540, asked: ['bench-end-caps'] })
    const holding = { ...save, carrying: [{ part: 'bench-end-caps', plastic: 'TPU' as const }] }

    // 2. Do one thing: look for her both times
    const found = [save, holding].map(each => roomOf(each, 'Joyce'))

    // 3. Check: with her bees, and then at the station
    expect(found).toEqual(['allotments', 'station'])
  })
})

describe('what they say when nobody needs you', () => {
  const saysOf = (save: Save, who: Who) => idle[who].filter(({ when }) => !when || when(village, save)).map(({ says }) => says).join(' ')
  /** Who says it, which words, what was mended, and how many mornings it takes for them to be true. */
  const later: [Who, string, string, number][] = [
    ['Noor', 'danced on the quay', 'lantern-clips', 7],
    ['Fitz', 'nine hours', 'water-butt-tap', 1],
    ['Fitz', 'every day to look at it', 'marrow-cradle', 2],
    ['Mr Cole', 'frightened a plumber', 'ghost-train-jaw', 1],
    ['Kit', 'two jobs', 'big-wheel-gear', 1],
    ['Olwen', 'watch it all day', 'big-wheel-gear', 1],
    ['Arthur', 'One train a day', 'ticket-machine-gear', 1],
    ['Arthur', 'asked to stay', 'suitcase-wheel', 1],
    ['Ines', 'unpacked one drawer', 'suitcase-wheel', 1],
    ['Tomasz', 'before it was sent', 'belt-roller', 1],
    ['Joyce', 'Tuesdays and Thursdays', 'bench-end-caps', 1],
    ['Wren', 'every morning', 'missing-f', 1],
    ['Pat', 'four cups', 'walking-stick-foot', 1],
    ['Ida', 'this morning', 'walking-stick-foot', 1],
    ['Bex', 'keeps coming round', 'lens-gear', 1],
    ['Dev', 'nodding back', 'lens-gear', 1],
    ['Mags', 'by the light', 'lens-gear', 1],
    ['Len', 'my last run', 'lens-gear', 1],
  ]

  it.each(later)('%s waits to say “%s” until it can have happened', (who, words, part, mornings) => {
    // 1. Set up: day 20, a Saturday, with that mended today, the day before it is true, and exactly long enough ago
    const mended = [0, mornings - 1, mornings].map(ago =>
      nearlyDone([], [], { day: 20, fitted: { ...allBut(), [part]: { ...fitted(part)[part]!, day: 20 - ago } } }))

    // 2. Do one thing: read what they could say each time
    const heard = mended.map(save => saysOf(save, who).includes(words))

    // 3. Check: not today, not a day too soon, and then yes
    expect(heard).toEqual([false, false, true])
  })

  it('is about another day than the one it is', () => {
    // 1. Set up: a week after everything, from Monday to Sunday
    const week = Array.from({ length: 7 }, (_, day) => nearlyDone([], [], { day: 36 + day }))

    // 2. Do one thing: see on which of them Mrs Lall speaks of Wednesday, and Noor of Friday
    const said = [['Mrs Lall', 'on the Wednesday'], ['Noor', 'on Friday']].map(([who, words]) => week.map(save => saysOf(save, who as Who).includes(words!)))

    // 3. Check: not on Tuesday or Wednesday, and not on Friday
    expect(said).toEqual([
      [true, false, false, true, true, true, true],
      [true, true, true, true, false, true, true],
    ])
  })

  /** Who says it, which words, and what has to be mended for them to stop being true. */
  const until: [Who, string, string][] = [
    ['Marta', 'took the doorbell apart', 'belt-roller'],
    ['Wren', 'eleven broken things', 'star-map-pins'],
    ['Bex', 'Has Dev slept?', 'washing-machine-foot'],
    ['Arthur', 'No trains today', 'ticket-machine-gear'],
  ]

  it.each(until)('has %s stop saying “%s” once it is no longer so', (who, words, part) => {
    // 1. Set up: everything mended but that, and then that as well, this minute
    const [before, after] = [nearlyDone([part], [], { asked: [part] }), nearlyDone([], [], { fitted: { ...allBut(), [part]: { ...fitted(part)[part]!, day: 30 } } })]

    // 2. Do one thing: read what they could say both times
    const heard = [before, after].map(save => saysOf(save, who).includes(words))

    // 3. Check: yes, and then no
    expect(heard).toEqual([true, false])
  })

  it('leaves the once-a-year music alone for a week, and then has it out every Tuesday', () => {
    // 1. Set up: the key fitted on a Tuesday, day 16, and every Tuesday from then on
    const tuesdays = [16, 23, 30].map(day => nearlyDone([], ['lall-tuesday'], { day, fitted: { ...allBut(), 'music-box-key': { ...fitted('music-box-key')['music-box-key']!, day: 16 } } }))

    // 2. Do one thing: see when there is a tune at her window, and on the day after the second
    const isOut = [...tuesdays, { ...tuesdays[1]!, day: 24 }].map(save => isMusicOut(village, save))

    // 3. Check: not while she still keeps it for once a year, and only on a Tuesday
    expect(isOut).toEqual([false, true, true, false])
  })

  it('has Len listen to the cricket only at home, where the radio is', () => {
    // 1. Set up: his knob is on, at nine and at noon, and then at nine once he is back on the tram
    const save = saveWith({ day: 3, fitted: fitted('gate-handle', 'radio-knob') })
    const times = [{ ...save, minute: 540 }, { ...save, minute: 720 }, { ...save, minute: 540, fitted: fitted('gate-handle', 'radio-knob', 'tram-lever') }]

    // 2. Do one thing: see where he is each time, and whether he could shush you
    const found = times.map(time => [roomOf(time, 'Len'), saysOf(time, 'Len').includes('Last over')])

    // 3. Check: only in the armchair
    expect(found).toEqual([['cottage', true], ['street', false], ['street', false]])
  })

  it('never has Len speak of his last run before he has made it', () => {
    // 1. Set up: the morning after the light, for somebody who went home without the last tram
    const [missed, ridden] = [['last-tram'], []].map(unseen => nearlyDone([], unseen))

    // 2. Do one thing: talk to him often enough to hear everything he has
    const heard = [missed!, ridden!].map(save => Array.from({ length: 40 }, (_, minute) => talkTo(village, { ...save, minute: 600 + minute }, 'Len').says.map(({ words }) => words).join(' ')).join(' '))

    // 3. Check: only after the tram
    expect(heard.map(words => words.includes('That was my last run.'))).toEqual([false, true])
  })
})

describe('fitz’s cup', () => {
  it('is on the shelf in the post office, and nowhere else', () => {
    // 1. Set up: he has given it to Pat
    const save = nearlyDone([], [])

    // 2. Do one thing: find every cup you can look at
    const cups = Object.values(rooms).flatMap(({ id, things }) => things.filter(({ use, when }) => use.kind === 'look' && use.label === 'Look at the cup' && (!when || when(save))).map(() => id))

    // 3. Check: there is one
    expect(cups).toEqual(['post-office'])
  })
})
