import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { arriving, BENCHES, canDoAgain, closeStall, copyKey, decodeSave, doAgain, find, fit, guide, hasStallToCome, isTakenAway, layOut, onTheStep, partsOf, passTime, pickUp, printCopy, printJob, runPrinters, scenes, sleepsInUntil, stallDay, village, villageCalled, villages, whatShows, whatsOn, whoElse, withSpareSquares } from '../src'
import { everywhere, fitted, plenty, printers, questsOver, saveWith, withDrawings, yourHouse } from './save-with'

/** What the months, the bench and the side quests ask of a village down the line, and it of them. */

const RATTLING = villageCalled('much-rattling')
const WEDNESDAY = 31
const at = (hour: number) => hour * 60
/** Every scene but the ones in the village that still have to happen. */
const heard = (...toCome: string[]) => scenes.map(({ id }) => id).filter(id => !toCome.includes(id))
/** A day when there is nothing to do at home and nobody there with anything to say, and nothing mended down the line but these. */
function quietAtHome(done: readonly string[] = [], more: Partial<Save> = {}): Save {
  const home = village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')
  return saveWith({ day: 32, minute: at(10), hasTicket: true, open: everywhere, place: 'works-1', canCarry: 4, spools: plenty, quests: questsOver, seen: heard('much-rattling-mended', 'the-light'), fitted: fitted(...home, ...yourHouse, ...done), ...more })
}
const parcel = (day: number) => ({ id: 'van-1', day, spools: { PLA: 3 } })

describe('a day with a village down the line in it', () => {
  it('starts early on a Wednesday if there is something for the table, as long as there is still time to get to it', () => {
    // 1. Set up: a full box on a Wednesday, at seven, at an hour before the table packs up and a minute after that, and with nothing in the box
    const wednesday = (minute: number, stock: Save['stock'] = { 'vent-clips': 4 }) => quietAtHome([], { day: WEDNESDAY, minute, rewards: ['lane-stall'], stock, fitted: fitted('ticket-machine-gear') })
    const saves = [wednesday(at(7)), wednesday(at(16) - 1), wednesday(at(16)), wednesday(at(7), {})]

    // 2. Do one thing: ask if there is a table to get up for
    const isWorthIt = saves.map(save => hasStallToCome(village, save))

    // 3. Check: until the last railcar that would get you there, and never with an empty box
    expect(isWorthIt).toEqual([true, true, false, false])
  })

  it('lets you lie in when everybody who wants a word is an hour away', () => {
    // 1. Set up: nothing to do at home, and Hilda, Cyril and Bea all with something to ask
    const save = quietAtHome([], { minute: at(7) })

    // 2. Do one thing: ask who is after a word at each end, and how long the bed would let you sleep
    const [home, lane] = (['bedroom', 'much-rattling'] as const).map(here => whoElse(village, save, here))
    const until = sleepsInUntil(village, save)

    // 3. Check: only in the lane, and they never named a day, so they keep
    expect([home, lane!.length]).toEqual([[], 3])
    expect(until).toBeGreaterThan(save.day)
  })

  it('has the table on the calendar every Wednesday, and the pier every Saturday', () => {
    // 1. Set up: a Monday, with both of them yours
    const save = quietAtHome([], { day: 29, rewards: ['lane-stall'] })

    // 2. Do one thing: read the week
    const week = Array.from({ length: 7 }, (_, index) => 29 + index).flatMap(day => whatsOn(village, save, day).flatMap(thing => thing.kind === 'stall' ? [[day, thing.pitch.area, thing.pitch.opens, thing.pitch.closes]] : []))

    // 3. Check: one of each, at hours of their own
    expect(week).toEqual([[WEDNESDAY, 'much-rattling', at(11), at(17)], [WEDNESDAY + 3, 'pier', at(17), at(22)]])
  })

  it('has whoever is after a word on the calendar, on the side of the line that you are on', () => {
    // 1. Set up: three people with something to ask down the line, and nobody at home
    const save = quietAtHome()

    // 2. Do one thing: look at today from your bedroom, and from the lane
    const [home, lane] = (['bedroom', 'much-rattling'] as const).map(here => whatsOn(village, save, save.day, here).find(({ kind }) => kind === 'after-a-word'))

    // 3. Check: nobody to see at home, and all three where they are
    expect(home).toBeUndefined()
    expect(lane).toMatchObject({ who: expect.arrayContaining(['Hilda', 'Cyril', 'Bea']) })
  })

  it('leaves a parcel on your step until you are home, and never turns you round for it', () => {
    // 1. Set up: a parcel due this morning, the teapot measured, and you in the tea room from before it comes until after
    const early = quietAtHome([], { minute: at(6), asked: ['teapot-lid-ring'], deliveries: [parcel(32)], seen: heard('much-rattling-mended') })
    const later = passTime(village, early, at(6))

    // 2. Do one thing: ask what is next, in the tea room with a job there and with none, and then at home
    const nothing = { ...later, asked: [], fitted: { ...later.fitted, ...fitted(...partsOf(RATTLING)) }, seen: heard() }
    const next = [guide(village, later, null, 'tea-room'), guide(village, nothing, null, 'tea-room'), guide(village, nothing, null, 'station')]

    // 3. Check: the teapot, the railcar home, and only then the parcel, which is still there
    expect(next.map(({ to }) => to)).toEqual([{ room: 'tea-room', thing: 'teapot-lid-ring' }, { room: 'much-rattling', thing: 'railcar' }, { room: 'garden', thing: 'parcel' }])
    expect(onTheStep(later)).toHaveLength(1)
  })

  it('keeps a side quest from home out of the way while there is something to mend in the village, and has it for you when you are back', () => {
    // 1. Set up: Joyce’s quest said yes to, nothing found yet, and the drum foot asked for
    const [quest] = village.quests.list.filter(({ steps }) => steps[1]?.kind === 'look')
    const save = quietAtHome([], { asked: ['drum-foot'], quests: { ...questsOver, [quest!.id]: { step: 1, day: 30 } } })

    // 2. Do one thing: ask what is next in the lane, and at home, before the drum foot and after it
    const done = { ...save, asked: [], fitted: { ...save.fitted, ...fitted(...partsOf(RATTLING)) }, seen: heard() }
    const [there, thereAfter, home] = [guide(village, save, null, 'much-rattling'), guide(village, done, null, 'much-rattling'), guide(village, done, null, 'kitchen')]

    // 3. Check: the drum, the railcar, and then the quest
    expect(there!.to).toEqual({ room: 'much-rattling', thing: 'drum-foot' })
    expect(thereAfter!.to).toEqual({ room: 'much-rattling', thing: 'railcar' })
    expect(home!.to).not.toBeNull()
    expect(home!.words).not.toMatch(/railcar|Rattling|bed/)
  })
})

describe('what you make for a village', () => {
  it('sells from the table in the lane in a finish too, for a third more', () => {
    // 1. Set up: a Wednesday with six plain cable clips in the box, and the same in silk
    const box = (item: string) => quietAtHome([], { day: WEDNESDAY, minute: at(12), cash: 0, rewards: ['lane-stall'], stock: { [item]: 6 } })
    const saves = [box('cable-clips'), box(copyKey({ item: 'cable-clips', finish: 'silk' }))]

    // 2. Do one thing: open the table and tell everybody whose each one was
    const [plain, silk] = saves.map((save) => {
      const day = stallDay(village, save)
      return closeStall(village, save, day, day.talkers.map(() => 'whose' as const))
    })

    // 3. Check: as many gone out of each box, and more money for the silk
    const [plainLeft, silkLeft] = [plain!, silk!].map(({ stock }) => Object.values(stock))
    expect(silkLeft).toEqual(plainLeft)
    expect(plain!.stock).not.toEqual(saves[0]!.stock)
    expect(silk!.cash).toBeGreaterThan(plain!.cash)
  })

  it('can have the spare squares of a plate, once there is a table to sell it from, and they count yours in a finish', () => {
    // 1. Set up: an idle printer and nothing ordered, no pegs in the pier’s awning, in your first week and then with a table in the lane, and a box full of silk
    const home = village.parts.map(({ id }) => id).filter(id => !['lens-gear', 'stall-pegs'].includes(id))
    const idle = (more: Partial<Save>) => quietAtHome([], { boxes: [], printers: printers(4), fitted: fitted(...home), ...more })
    const saves = [idle({ day: 5 }), idle({ rewards: ['lane-stall'] }), idle({ rewards: ['lane-stall'], stock: { [copyKey({ item: 'cable-clips', finish: 'silk' })]: 99 } })]

    // 2. Do one thing: fill a plate with nothing on it, and put it in the queue
    const filled = saves.map((save) => {
      const laying = withSpareSquares(village, save, { kind: 'small', plastic: 'PLA', things: [] })
      return { onIt: laying.things.length, queue: layOut(village, save, [laying]).plates.length }
    })

    // 3. Check: only with somewhere to sell it, and not when the box is full of yours
    expect(filled[0]).toEqual({ onIt: 0, queue: 0 })
    expect(filled[1]!.onIt).toBeGreaterThan(1)
    expect(filled[1]!.queue).toBe(1)
    expect(filled[2]).toEqual({ onIt: 0, queue: 0 })
  })

  it('can be done from start to finish at the workbench down there, with no backpack', () => {
    // 1. Set up: the travelling printer, two empty hands, and all six of the first jobs asked for and measured
    const printer = { id: 'travelling', kind: 'travelling', job: null } as const
    const start = quietAtHome([], { canCarry: 1, printers: [...printers(1), printer], asked: RATTLING.jobs, measured: RATTLING.jobs })

    // 2. Do one thing: print each on the bench in the tea room, pick it up and fit it, one after another
    const end = RATTLING.jobs.reduce<Save>((save, id) => {
      const printing = printJob(village, save, printer.id, id, find(village, id).plastic, 'much-rattling').save
      const made = runPrinters(village, printing, find(village, id).minutes * 10)
      return fit(village, pickUp(made, id, 'much-rattling'), id, 0)
    }, start)

    // 3. Check: all six are in, and nothing is left on the bench or in your hands
    expect(RATTLING.jobs.filter(id => !end.fitted[id])).toEqual([])
    expect([end.carrying, end.shelf]).toEqual([[], []])
  })

  it('goes in from a full backpack, and stays on the bench while there is no room for it', () => {
    // 1. Set up: room for four things, with four in it for somebody else, and the drum foot finished on the bench in the village
    const [mine, ...others] = ['drum-foot', 'cup-rail-caps', 'window-wedges', 'shop-sign-hook', 'teapot-lid-ring'].map(part => ({ part, plastic: find(village, part).plastic }))
    const save = quietAtHome([], { canCarry: 4, asked: ['drum-foot', ...others.map(({ part }) => part)], carrying: others, shelf: [{ ...mine!, bench: 'much-rattling' }] })

    // 2. Do one thing: try to pick it up, then fit one of the others and try again
    const full = pickUp(save, 'drum-foot', 'much-rattling')
    const after = pickUp(fit(village, save, 'cup-rail-caps', 0), 'drum-foot', 'much-rattling')

    // 3. Check: it waits where it is, and then it is the fourth thing you are carrying
    expect(full).toBe(save)
    expect(after.carrying.map(({ part }) => part)).toEqual(['window-wedges', 'shop-sign-hook', 'teapot-lid-ring', 'drum-foot'])
    expect(after.shelf).toEqual([])
  })

  it('can be made again to do it better, and its hook in the lane is brass after that', () => {
    // 1. Set up: a shop sign hook that went in too loose, long ago
    const [loose] = Object.values(fitted('shop-sign-hook'))
    const save = quietAtHome(['shop-sign-hook'], { fitted: { ...fitted('ticket-machine-gear'), 'shop-sign-hook': { ...loose!, mistake: 'too-loose' } } })

    // 2. Do one thing: ask for it back in the notebook
    const again = doAgain(village, save, 'shop-sign-hook')

    // 3. Check: it shows what is wrong until then, and it is a job like any other afterwards
    expect(whatShows(village, save, 'shop-sign-hook')).toBe('too-loose')
    expect(again.asked).toEqual(['shop-sign-hook'])
    expect(again.fitted['shop-sign-hook']).toBeDefined()
  })
})

describe('what cannot be made again', () => {
  it('is anything that has gone off with somebody', () => {
    // 1. Set up: every side quest made badly and finished, with each of its answers
    const made = village.quests.list.flatMap(quest => (quest.answers ?? []).flatMap(answer => quest.steps.flatMap((step) => {
      if (step.kind !== 'make')
        return []
      const [plain] = Object.values(fitted(step.part))
      return [{ part: step.part, hasGone: (quest.takenAwayBy ?? []).includes(answer), save: quietAtHome([], { quests: { ...questsOver, [quest.id]: { step: quest.steps.length, day: 9, answer } }, fitted: { [step.part]: { ...plain!, isNeat: undefined, mistake: 'snapped' as const } } }) }]
    })))

    // 2. Do one thing: ask of each whether you could do it better
    const wrong = made.filter(({ part, save, hasGone }) => isTakenAway(village, save, part) !== hasGone || canDoAgain(village, save, part) === hasGone)

    // 3. Check: only the ones that are still where you put them, and there are some of each
    expect(wrong.map(({ part }) => part)).toEqual([])
    expect(new Set(made.map(({ hasGone }) => hasGone))).toEqual(new Set([true, false]))
  })
})

describe('a game saved in the middle of something', () => {
  it('opens again with a print going and a print waiting on every workbench there is', () => {
    // 1. Set up: a print on the travelling printer at each bench, at home and down the line, and another lying there
    const saves = BENCHES.map(bench => withDrawings(quietAtHome([], {
      asked: ['drum-foot', 'cup-rail-caps'],
      shelf: [{ part: 'cup-rail-caps', plastic: 'PLA', bench }],
      printers: [{ id: 'travelling', kind: 'travelling', job: { part: 'drum-foot', plastic: 'TPU', bench, left: 20, takes: 40 } }],
    })))

    // 2. Do one thing: write each one down and open it again
    const opened = saves.map(save => decodeSave(village, JSON.parse(JSON.stringify(save))))

    // 3. Check: the very same game, and there is a bench in every village
    expect(opened).toEqual(saves.map(value => ({ ok: true, value })))
    expect(villages.filter(({ id }) => !BENCHES.includes(id))).toEqual([])
  })

  it('opens again with the table given to you, a finish in the box and a village half mended', () => {
    // 1. Set up: seven of the eleven in, one of them wrong, a silk print for the box on its way, and Hilda met
    const done = partsOf(RATTLING).slice(0, 7)
    const start = quietAtHome(done, { rewards: ['lane-stall'], stock: { [copyKey({ item: 'cable-clips', finish: 'silk' })]: 2 }, finishes: { ...saveWith().finishes, silk: 6 }, seen: heard('much-rattling-mended', 'that-was-it'), printers: printers(1) })
    const save = withDrawings(printCopy(village, { ...start, fitted: { ...start.fitted, 'drum-foot': { ...start.fitted['drum-foot']!, mistake: 'too-loose' } } }, 'printer-1', 'cup-hooks', 'stall', 'silk').save)

    // 2. Do one thing: write it down and open it again
    const opened = decodeSave(village, JSON.parse(JSON.stringify(save)))

    // 3. Check: the very same game, with the print still going
    expect(save.printers[0]!.job).toMatchObject({ part: 'cup-hooks', finish: 'silk' })
    expect(opened).toEqual({ ok: true, value: save })
    expect(save.seen).toContain(arriving('much-rattling'))
  })
})
