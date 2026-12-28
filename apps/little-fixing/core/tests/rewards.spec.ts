import type { PlasticId, Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { spoolBought } from '../src/play/doing'
import { talkTo } from '../src/play/talk'
import { wake } from '../src/play/waking'
import { whatsOn } from '../src/play/whats-on'
import { addSpool } from '../src/rules/buying'
import { passTime, sleep } from '../src/rules/day'
import { onTheStep, openParcel } from '../src/rules/deliveries'
import { copySells } from '../src/rules/finishes'
import { stallDay } from '../src/rules/haggling'
import { letThemHelp } from '../src/rules/helpers'
import { fit } from '../src/rules/jobs'
import { layOut, withSpareSquares } from '../src/rules/plates'
import { finishStep } from '../src/rules/quests'
import { broughtBy, putInWindow, putOnShelf, sellFromTheWindow, shelfChoices, whatComesToday, windowChoices } from '../src/rules/regulars'
import { printsInASpool, shelfHolds, stallSells, windowHolds } from '../src/rules/rewards'
import { repairsOf } from '../src/rules/sets'
import { village } from '../src/rules/village'
import { railcar, rideTakes } from '../src/rules/villages'
import { scenes } from '../src/story/scenes'
import * as told from '../src/story/told'
import { everywhere, fitted, plenty, printers, questsOver, saveWith } from './save-with'

const HOUSE = repairsOf(village, 'home').map(({ id }) => id)
const total = (stock: Save['stock']) => Object.values(stock).reduce((sum, count) => sum + count, 0)
/** Late on, with nothing needed and nobody waiting. */
const late = (changes: Partial<Save> = {}) => saveWith({ day: 60, open: everywhere, hasTicket: true, place: 'works-3', quests: questsOver, fitted: fitted(...village.parts.map(({ id }) => id)), ...changes })

describe('the airing cupboard', () => {
  it('gets eleven prints out of a spool in place of nine, and as much more out of any you have started', () => {
    // 1. Set up: seven things done in the house and the eighth in your hand, with a new spool, a started one and a little left of a third
    const [eighth] = HOUSE.slice(7)
    const { plastic } = village.extras.find(({ id }) => id === eighth)!
    const save = saveWith({ day: 60, fitted: fitted(...HOUSE.slice(0, 7)), rewards: ['home-shelf'], asked: [eighth!], measured: [eighth!], carrying: [{ part: eighth!, plastic }], spools: { PLA: 18, PETG: 5, TPU: 0, ASA: 9, Nylon: 1 } })

    // 2. Do one thing: fit it, and then buy a spool
    const after = fit(village, save, eighth!, 0)
    const bought = addSpool(after, 'TPU')

    // 3. Check: nine before and eleven after, and two more in each spool there was
    expect([printsInASpool(save), printsInASpool(after)]).toEqual([9, 11])
    expect(after.spools).toEqual({ PLA: 22, PETG: 7, TPU: 0, ASA: 11, Nylon: 3 })
    expect(bought.spools.TPU).toBe(11)
  })
})

describe('a spool, once there is an airing cupboard', () => {
  it('has eleven prints in it wherever it came from, and Pat says so', () => {
    // 1. Set up: a cupboard and none, with money and the post office open, and Sunita’s table a step from done, which pays a spool of PLA
    const [table] = village.quests.list.filter(({ gives }) => gives && 'spool' in gives)
    const { spool } = table!.gives as { spool: PlasticId }
    const saves = [[], ['airing-cupboard']].map(rewards => saveWith({ rewards, cash: 500, open: ['home', 'street'], quests: { [table!.id]: { step: table!.steps.length - 1, day: 3 } } }))

    // 2. Do one thing: buy a spool of TPU, and finish the table
    const bought = saves.map(save => spoolBought(village, save, 'TPU'))
    const given = saves.map(save => finishStep(village, save, table!.id))

    // 3. Check: nine and then eleven, in the spool, in the words and in the present
    expect(bought.map(({ save }, index) => save.spools.TPU - saves[index]!.spools.TPU)).toEqual([9, 11])
    expect(bought.map(({ says }) => says)).toEqual([told.spoolBought('TPU', 9), told.spoolBought('TPU', 11)])
    expect(given.map((save, index) => save.spools[spool] - saves[index]!.spools[spool])).toEqual([9, 11])
  })
})

describe('the sign for your stall', () => {
  it('sells twenty things in an evening in place of fourteen, and spare squares are filled for as many', () => {
    // 1. Set up: a Saturday with plenty in the box, and a shop with an empty one, with the sign and without
    const saturday = late({ day: 62, minute: 18 * 60, stock: { 'dragon-eggs': 40 } })
    const shop = late({ stock: {}, printers: printers(12), spools: plenty, minute: 10 * 60 })
    const signed = (save: Save): Save => ({ ...save, rewards: ['painted-sign'] })

    // 2. Do one thing: count what sells, and what is in the box by the evening, after filling an empty plate twelve times over for Bex to put on
    const sold = [saturday, signed(saturday)].map((save) => {
      const { talkers, quietly } = stallDay(village, save)
      return quietly.length + talkers.reduce((sum, { others }) => sum + 1 + others.length, 0)
    })
    const made = [shop, signed(shop)].map((save) => {
      let after = save
      for (let plate = 0; plate < 12; plate++)
        after = layOut(village, after, [withSpareSquares(village, after, { kind: 'small', plastic: 'PLA', things: [] })])
      return total(passTime(village, letThemHelp(village, after), 10 * 60).stock)
    })

    // 3. Check: fourteen and twenty, both times
    expect(sold).toEqual([14, 20])
    expect(made).toEqual([14, 20])
    expect([stallSells(saturday), stallSells(signed(saturday))]).toEqual([14, 20])
  })
})

describe('the seat by the window', () => {
  it('makes an hour on the railcar go by in twenty minutes', () => {
    // 1. Set up: a ticket holder, and one with a seat
    const saves = [late(), late({ rewards: ['window-seat'] })]

    // 2. Do one thing: ask how long it takes
    const minutes = saves.map(rideTakes)

    // 3. Check: an hour, and a third of one
    expect(minutes).toEqual([railcar.takes, 20])
  })
})

describe('pat’s window', () => {
  const [eggs, silk] = ['dragon-eggs', 'dragon-eggs in silk']
  const inWindow = late({ rewards: ['pats-window'], stock: { [eggs]: 3, [silk]: 1, 'gate-handle': 1 }, patsWindow: [eggs, silk, null] })

  it('sells one of each thing in it every night, at the price on the ticket', () => {
    // 1. Set up: dragon eggs in it, some in silk, a gap, and all of them in the box at home
    const price = (finish?: 'silk') => copySells(village, { item: eggs, ...finish ? { finish } : {} })

    // 2. Do one thing: let two nights go by
    const first = sellFromTheWindow(village, inWindow)
    const second = sellFromTheWindow(village, { ...first, today: [] })

    // 3. Check: both the first night, and only the plain ones once the silk has run out. Nothing goes that is not in the window
    expect(first.stock).toEqual({ [eggs]: 2, 'gate-handle': 1 })
    expect(first.cash - inWindow.cash).toBe(price() + price('silk'))
    expect(second.today).toEqual([{ what: 'window', count: 1, money: price() }])
    expect(second.stock).toEqual({ [eggs]: 1, 'gate-handle': 1 })
  })

  it('is paid for in the morning, and is on the page at bedtime with the rest of the day', () => {
    // 1. Set up: the evening before, with a window and without one
    const evenings = [inWindow, { ...inWindow, rewards: [] }].map(save => ({ ...save, minute: 22 * 60 }))

    // 2. Do one thing: go to bed
    const sold = evenings.map(save => sleep(village, save).today.filter(({ what }) => what === 'window'))

    // 3. Check: two things sold while you were asleep, and nothing
    expect(sold[0]!.map(({ count }) => count)).toEqual([2])
    expect(sold[1]).toEqual([])
  })

  it('has room for three different things, and nothing at all until it is yours', () => {
    // 1. Set up: the window with nothing in it, and somebody who has not been given it
    const empty = { ...inWindow, patsWindow: [] }
    const nobodys = { ...empty, rewards: [] }

    // 2. Do one thing: put something in, move it along, take it out, and try a fourth place and something you do not make
    const one = putInWindow(village, empty, 0, eggs)
    const along = putInWindow(village, one, 2, eggs)
    const out = putInWindow(village, along, 2, null)

    // 3. Check: only ever in one place, and the very same save when it cannot be done
    expect([one, along, out].map(({ patsWindow }) => patsWindow)).toEqual([[eggs, null, null], [null, null, eggs], [null, null, null]])
    expect(putInWindow(village, empty, 3, eggs)).toBe(empty)
    expect(putInWindow(village, empty, 0, 'the moon')).toBe(empty)
    expect(putInWindow(village, nobodys, 0, eggs)).toBe(nobodys)
    expect(sellFromTheWindow(village, { ...inWindow, rewards: [] }).cash).toBe(inWindow.cash)
    expect(windowHolds(nobodys)).toBe(0)
  })

  it('offers whatever you make to sell, and anything in the box in a finish', () => {
    // 1. Set up: a silk dragon egg in the box
    // 2. Do one thing: read the choices
    const choices = windowChoices(village, inWindow)

    // 3. Check: the plain one and the silk one, and nothing twice
    expect(choices).toEqual(expect.arrayContaining([eggs, silk]))
    expect(new Set(choices).size).toBe(choices.length)
  })

  it('still offers a thing in the window after the last one has sold, so it can be moved or put back', () => {
    // 1. Set up: a night on which the only silk one sells
    const sold = sellFromTheWindow(village, inWindow)

    // 2. Do one thing: move the silk one along to the gap
    const moved = putInWindow(village, sold, 2, silk)

    // 3. Check: there is none in the box, it is one of the choices, and it is in its new place
    expect(sold.stock[silk]).toBeUndefined()
    expect(windowChoices(village, sold)).toContain(silk)
    expect(moved.patsWindow).toEqual([eggs, null, silk])
  })
})

describe('the shelf in your bedroom', () => {
  it('holds six things you have made, and uses none of them up', () => {
    // 1. Set up: a shelf, a gate handle on the gate, and a dragon egg in the box
    const save = saveWith({ rewards: ['home-shelf'], fitted: fitted('gate-handle'), stock: { 'dragon-eggs': 2 } })

    // 2. Do one thing: put both up, and then move one along
    const both = putOnShelf(village, putOnShelf(village, save, 0, 'gate-handle'), 5, 'dragon-eggs')
    const moved = putOnShelf(village, both, 1, 'gate-handle')

    // 3. Check: six places, one of each, the box as it was, and nothing up there that you have never made
    expect(shelfHolds(save)).toBe(6)
    expect(shelfChoices(village, save)).toEqual(['gate-handle', 'dragon-eggs'])
    expect(both.homeShelf).toEqual(['gate-handle', null, null, null, null, 'dragon-eggs'])
    expect(moved.homeShelf).toEqual([null, 'gate-handle', null, null, null, 'dragon-eggs'])
    expect(moved.stock).toEqual(save.stock)
    expect(putOnShelf(village, save, 0, 'bath-plug')).toBe(save)
    expect(putOnShelf(village, save, 6, 'gate-handle')).toBe(save)
  })
})

describe('putting one thing where another is', () => {
  it('changes the two of them round, on the shelf and in the window, and leaves the gaps alone', () => {
    // 1. Set up: two things and a gap in each
    const save = late({ rewards: ['home-shelf', 'pats-window'], homeShelf: ['gate-handle', 'radio-knob', null, null, null, null], patsWindow: ['gate-handle', 'radio-knob', null] })

    // 2. Do one thing: put the second where the first is
    const shelf = putOnShelf(village, save, 0, 'radio-knob').homeShelf
    const window = putInWindow(village, save, 0, 'radio-knob').patsWindow

    // 3. Check: both are still there, the other way round
    expect(shelf).toEqual(['radio-knob', 'gate-handle', null, null, null, null])
    expect(window).toEqual(['radio-knob', 'gate-handle', null])
  })
})

describe('what can go on it', () => {
  it('is never a piece of the lens gear, because there is one lighthouse', () => {
    // 1. Set up: everything mended
    const save = late({ rewards: ['home-shelf'] })

    // 2. Do one thing: read what there is to put up
    const choices = shelfChoices(village, save)

    // 3. Check: all sixty but that one
    expect(choices).not.toContain('lens-gear')
    expect(choices).toHaveLength(village.parts.length - 1)
  })
})

describe('what comes on the same day every week', () => {
  // Day 57 is a Monday.
  const sunday = late({ day: 56, minute: 21 * 60, rewards: ['maize', 'night-boats'] })

  it('is a spool of maize on a Monday from Fitz, and one in a finish on a Friday off the boat', () => {
    // 1. Set up: a Sunday night with both to look forward to
    // 2. Do one thing: go to bed seven times
    const mornings = Array.from({ length: 7 }).reduce<Save[]>(all => [...all, sleep(village, { ...all.at(-1)!, minute: 21 * 60 })], [sunday]).slice(1)
    const last = mornings.at(-1)!
    const [maize, boat] = onTheStep(last)

    // 3. Check: one the first morning, and the other on the Friday, each once, with whoever it is from
    expect(mornings.map(save => onTheStep(save).length)).toEqual([1, 1, 1, 1, 2, 2, 2])
    expect([maize!.spools, broughtBy(last, maize!)!.who]).toEqual([{ PLA: 1 }, 'Fitz'])
    expect([Object.values(boat!.finishes!), broughtBy(last, boat!)!.who]).toEqual([[1], 'Ida'])
    expect(boat!.finishes).not.toHaveProperty('beach')
  })

  it('goes on the rack like any other spool', () => {
    // 1. Set up: Monday morning, with Fitz’s spool on the step
    const monday = sleep(village, sunday)

    // 2. Do one thing: open it
    const after = openParcel(village, monday)

    // 3. Check: a spool more, and nothing left on the step
    expect(after.spools.PLA - monday.spools.PLA).toBe(printsInASpool(monday))
    expect(after.deliveries).toEqual([])
  })

  it('says who has been as you wake up, and does not say it was the van', () => {
    // 1. Set up: Sunday night
    // 2. Do one thing: wake up on Monday
    const says = wake(village, sunday, sleep(village, sunday), 'slept').says.map(({ words }) => words)

    // 3. Check: Fitz
    expect(says.some(words => words.startsWith('Fitz has been'))).toBe(true)
    expect(says).not.toContain(told.vanCame[0]!.words)
  })

  it('comes once, however often the morning is looked at', () => {
    // 1. Set up: Monday morning, with his spool on the step
    const monday = sleep(village, sunday)

    // 2. Do one thing: ask what comes today all over again
    const again = whatComesToday(monday)

    // 3. Check: the very same save
    expect(again).toBe(monday)
  })

  it('is the van that you hear about, on a morning when both have been', () => {
    // 1. Set up: Sunday night, with a spool on its way that you ordered
    const ordered = { ...sunday, deliveries: [{ id: 'van-1', day: 57, spools: { TPU: 1 } }] }

    // 2. Do one thing: wake up on Monday, whichever of them was there first
    const monday = sleep(village, ordered)
    const says = [monday, { ...monday, deliveries: [...monday.deliveries].reverse() }].map(morning => wake(village, ordered, morning, 'slept').says.map(({ words }) => words))

    // 3. Check: two parcels on the step, and one line about them
    expect(onTheStep(monday)).toHaveLength(2)
    expect(says.map(lines => lines.includes(told.vanCame[0]!.words))).toEqual([true, true])
    expect(says.flat().some(words => words.startsWith('Fitz has been'))).toBe(false)
  })

  it('is on the calendar as a parcel on the day itself, and not twice', () => {
    // 1. Set up: Monday morning
    const monday = sleep(village, sunday)

    // 2. Do one thing: read today
    const kinds = whatsOn(village, monday, monday.day).map(({ kind }) => kind)

    // 3. Check: the parcel, and nothing else about it
    expect(kinds).toContain('parcel')
    expect(kinds).not.toContain('regular')
  })

  it('is on the calendar for every one that is still to come, and not before you have it', () => {
    // 1. Set up: a Sunday with both, and with neither
    const days = Array.from({ length: 14 }, (_, index) => 57 + index)

    // 2. Do one thing: read the next two weeks
    const [theirs, none] = [sunday, { ...sunday, rewards: [] }].map(save => days.filter(day => whatsOn(village, save, day).some(({ kind }) => kind === 'regular')))

    // 3. Check: two Mondays and two Fridays, and nothing
    expect(theirs).toEqual([57, 61, 64, 68])
    expect(none).toEqual([])
  })
})

describe('what Fitz does once there is nothing left to mend on the allotments', () => {
  it('is plant maize, or keep it in jam jars until it is warm enough, and he tells you once', () => {
    // 1. Set up: the maize is yours, in July and in December, and nobody else has anything to say
    const others = scenes.map(({ id }) => id).filter(id => !id.startsWith('reward-maize'))
    const saves = [16, 51].map(day => late({ day, minute: 600, rewards: ['maize'], seen: others }))

    // 2. Do one thing: let him tell you, and walk up to him again half a year later
    const told = saves.map(save => talkTo(village, save, 'Fitz'))
    const again = told.map(({ save }) => talkTo(village, { ...save, day: save.day + 42 }, 'Fitz'))
    const words = told.map(({ says }) => says.map(line => line.words).join(' '))

    // 3. Check: planted only in July, and never told again in the other half of the year
    expect(words[0]).toContain('I have planted maize')
    expect(words[1]).toContain('jam jars')
    expect(words[1]).not.toContain('planted')
    expect(again.flatMap(({ says }) => says).some(line => /maize\. It’s what|is to be maize/.test(line.words))).toBe(false)
  })
})
