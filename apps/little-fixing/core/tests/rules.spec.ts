import type { Slip } from '../src/rules/deliveries'
import type { Rules, Save, Village } from '../src/rules/types'
import { describe, expect, it, vi } from 'vitest'
import { lightAt } from '../src/clock'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { buyGear, buySpool, gearCosts, spoolCosts } from '../src/rules/buying'
import { passTime, sleep } from '../src/rules/day'
import { openParcel, PATS_VAN, placeOrder } from '../src/rules/deliveries'
import { copySells } from '../src/rules/finishes'
import { helpers } from '../src/rules/helpers'
import { allHeard } from '../src/rules/house'
import { uses } from '../src/rules/items'
import { fit, isFreeToAsk } from '../src/rules/jobs'
import { ordersItHolds, ordersToday } from '../src/rules/order-book'
import { boxUp } from '../src/rules/orders'
import { isQuiet, printMinutes, saleMinutes, whyNot } from '../src/rules/printing'
import { STALL_SELLS } from '../src/rules/rewards'
import { newSave } from '../src/rules/save'
import { shellsEarned } from '../src/rules/shells'
import { fifthOff, stallDay, stallIsOn } from '../src/rules/stall'
import { village } from '../src/rules/village'
import { scenes } from '../src/story/scenes'
import { fitted, printers, questsOver, saveWith } from './save-with'

/** A village where not one of the numbers is the real one, so a number left in the code gives itself away. */
vi.mock('../src/rules/village.json', async (original) => {
  const { default: real } = await original<{ default: Village }>()
  const rules: Rules = {
    start: { cash: 31, canCarry: 2, spools: { PLA: 6, PETG: 7, TPU: 8, ASA: 9, Nylon: 1 } },
    day: { starts: 480, bedtime: 1140, quietFrom: 1260, nodOff: 1440, dryUntil: 2, longestSleepIn: 3 },
    asking: { fewestMornings: 5, mostMornings: 5 },
    plastic: { printsInASpool: 12, printsForABigPart: 2, wrongOneCracksFrom: 2, wrongOneCracksBy: 4 },
    carrying: { backpack: 3, bike: 6 },
    printers: { nextSmallOneDearerBy: 50, travellingTakes: 200, travellingLongest: 30 },
    orders: { aDay: 1, partsForOneMore: 10, shopPartsForOneMore: 4, withVisitors: 7, onMarketDay: 20, aPrinterSpace: 10, boxingTakes: 1 },
    stall: { opens: 1000, closes: 1100, early: { opens: 600, closes: 650 }, sells: 6, fewestToTalk: 2, mostToTalk: 2, paysFrom: 50, paysTo: 50, knocksOff: 50 },
    helpers: { devAtPrinters: 3, martaAtParts: 2, patternsSave: 50 },
    shells: { partsForOne: 2 },
    deliveries: { fromDay: 4, spoolsGoIn: 2, mostSpools: 4, percentOff: 50, vanCosts: 7, vanGoes: 600 },
    stamps: { freeSpoolEvery: 3 },
    finishes: { printsInASpool: 2, dearerBy: 100 },
    weather: real.rules.weather,
    daylight: { ...real.rules.daylight, May: { firstLight: 500, goldUntil: 600, orangeFrom: 700, roseFrom: 800, blueFrom: 900 } },
  }
  return { default: { ...real, rules } }
})

const street: Partial<Save> = { open: ['home', 'street'], cash: 500 }
const first = (count: number) => fitted(...village.parts.slice(0, count).map(({ id }) => id))

/** Nobody left who could want anything, not even a favour, and every scene heard. */
const nobodyNeedsYou: Partial<Save> = { quests: questsOver, open: ['home', 'street'], fitted: first(15), hasTicket: false, seen: scenes.map(({ id }) => id) }

describe('a number changed in village.json', () => {
  it('changes what you start with, and when you get up', () => {
    // 1. Set up: the changed village
    // 2. Do one thing: start a new game
    const save = newSave(1)

    // 3. Check: its money, its hands, its plastic and its morning
    expect(save).toMatchObject({ cash: 31, canCarry: 2, spools: { PLA: 6, PETG: 7, TPU: 8, ASA: 9, Nylon: 1 }, minute: 480 })
  })

  it('changes when you can go to bed, when it goes quiet and when you nod off', () => {
    // 1. Set up: a minute before each of the three, and the minute itself
    const at = (minute: number) => saveWith({ minute })

    // 2. Do one thing: go to bed, ask the printer, and stay up for one more minute
    const days = [at(1139), at(1140)].map(save => sleep(village, save).day)
    const quiet = [at(1259), at(1260)].map(save => isQuiet(village, save))
    const nights = [at(1438), at(1439)].map(save => passTime(village, save, 1).day)

    // 3. Check: each happens on its minute, and not before
    expect([days, quiet, nights]).toEqual([[1, 2], [false, true], [1, 2]])
  })

  it('changes when it gets light and dark, and how long you can sleep in', () => {
    // 1. Set up: a May that is dark until twenty past eight and again by three, and a day with nobody left to ask for anything, and nothing left to hear in the house
    const minutes = [490, 550, 650, 750, 850, 950]

    // 2. Do one thing: see when the lamps are on, and how far the bed would go
    const lamps = minutes.map(minute => lightAt(minute, 'May').lamps)
    const until = sleepsInUntil(village, saveWith({ ...nobodyNeedsYou, day: 7, seen: [...nobodyNeedsYou.seen ?? [], ...allHeard(village)] }))

    // 3. Check: on before first light, off all day and on from 1:20pm, and three days at the most
    expect(lamps).toEqual([1, 0, 0, 0, 1, 1])
    expect(until).toBe(10)
  })

  it('changes how long somebody waits to ask again, and how soon the wrong plastic cracks', () => {
    // 1. Set up: day one, holding a gate handle in PLA
    const save = saveWith({ asked: ['gate-handle'], carrying: [{ part: 'gate-handle', plastic: 'PLA' }] })
    const [gate] = village.parts

    // 2. Do one thing: fit it with the lowest roll, and with the highest
    const [soonest, latest] = [0, 0.999].map(roll => fit(village, save, 'gate-handle', roll))

    // 3. Check: two to four days for the crack, and five mornings before Bex can ask for anything
    expect([soonest!.cracks[0]!.day, latest!.cracks[0]!.day]).toEqual([3, 5])
    expect([5, 6].map(day => isFreeToAsk(village, { ...soonest!, day }, gate!))).toEqual([false, true])
  })

  it('changes how far a spool goes', () => {
    // 1. Set up: £500 on the high street, and six prints of PLA
    const save = saveWith(street)

    // 2. Do one thing: buy a spool of it
    const after = buySpool(village, save, 'PLA')

    // 3. Check: twelve more, and two of them for a big part
    expect([after.spools.PLA, uses({ big: true })]).toEqual([18, 2])
  })

  it('changes what a bag holds, and what the counter says it holds', () => {
    // 1. Set up: £500 on the high street
    const save = saveWith(street)

    // 2. Do one thing: buy the backpack
    const after = buyGear(village, save, 'backpack')

    // 3. Check: three things, and nowhere does it still say four or eight
    expect(after.canCarry).toBe(3)
    expect(village.gear.filter(({ id }) => id === 'backpack' || id === 'bike').map(({ goodFor }) => goodFor)).toEqual(['Carry 3 things', 'Carry 6 things, and get there faster'])
  })

  it('changes what the next printer costs, and what the travelling one can manage', () => {
    // 1. Set up: one printer and then two, and a travelling one with a handle to print, which takes 40 minutes at home
    const bag = { id: 'bag', kind: 'travelling' as const, job: null }
    const save = saveWith({ printers: [bag], measured: ['gate-handle'] })

    // 2. Do one thing: ask the price, how long it would take, and why it cannot
    const prices = [1, 2].map(count => gearCosts(village, saveWith({ printers: printers(count) }), 'small-printer'))
    const answers = [printMinutes(village, bag, 'gate-handle'), whyNot(village, save, 'bag', 'gate-handle', 'ASA', 'harbour')]

    // 3. Check: half as much again, twice as long, and too much for a printer that stops at half an hour
    expect(prices).toEqual([60, 90])
    expect(answers).toEqual([80, 'too-big'])
  })

  it('changes how many orders come, how many wait, and how long one takes to pack', () => {
    // 1. Set up: a Monday, with nothing fitted, ten parts, ten and the shop, the train, and the market on a Friday
    const saves = [{}, { fitted: first(10) }, { fitted: first(10), place: 'shop' as const }, { fitted: fitted('ticket-machine-gear') }, { fitted: fitted('lantern-clips'), day: 5 }].map(saveWith)
    const parcel = saveWith({ shelf: [{ part: 'gate-handle', plastic: 'ASA', for: 'order-1' }] })

    // 2. Do one thing: count the morning's orders, and what the box holds, and pack one
    const orders = saves.map(save => ordersToday(village, save))
    const packed = boxUp(village, parcel)

    // 3. Check: one a day, and one, two, seven and twenty more. Two spaces hold twenty, and packing takes a minute
    expect(orders).toEqual([1, 2, 4, 8, 21])
    expect([ordersItHolds(village, saveWith()), packed.minute - parcel.minute]).toEqual([20, 1])
  })

  it('changes the stall: its hours, how much goes, who stops, and what they will pay', () => {
    // 1. Set up: a Saturday on the pier, with ten dragon eggs in the box at £24 each
    const save = saveWith({ day: 6, fitted: fitted('stall-pegs'), stock: { 'dragon-eggs': 10 } })

    // 2. Do one thing: look at it a minute either side of each end, and see who comes
    const isOpen = [999, 1000, 1099, 1100].map(minute => stallIsOn({ ...save, minute }))
    const { talkers, quietly } = stallDay(village, save)

    // 3. Check: the changed hours, six sold with two talking, and everybody stopping at half price, which is what comes off
    expect(isOpen).toEqual([false, true, true, false])
    expect([STALL_SELLS, talkers.length, quietly.length]).toEqual([6, 2, 4])
    expect([...talkers.map(({ limit }) => limit), fifthOff(24)]).toEqual([12, 12, 12])
  })

  it('changes who comes to help, what the old patterns save, and when a shell is yours', () => {
    // 1. Set up: three printers, with the drawer pulls fitted, and two things in TPU
    const save = saveWith({ printers: printers(3), fitted: fitted('pattern-drawer-pulls', 'printer-feet', 'washing-machine-foot') })

    // 2. Do one thing: see who is there, how long a dragon egg takes, and which shells there are to wear
    const answers = [helpers(village, save), saleMinutes(village, save, 'dragon-eggs'), shellsEarned(save)]

    // 3. Check: both of them, half of 310 minutes, and coral, which is TPU
    expect(answers).toEqual([['Dev', 'Marta'], 155, ['sand', 'coral']])
  })

  it('changes the van, the stamp card and the finishes', () => {
    // 1. Set up: £500, Pat has told you about the van, and it is a minute before it goes, and then the minute it does
    const save = saveWith({ ...street, day: 4, seen: [PATS_VAN], fitted: fitted('stall-pegs') })
    const slip: Slip = { spools: { PLA: 1 }, finishes: { silk: 1 } }

    // 2. Do one thing: order two spools at each, buy three over the counter, and ask the price of a thing in silk
    const [before, after] = [599, 600].map(minute => placeOrder(village, { ...save, minute }, slip))
    const bought = buySpool(village, buySpool(village, save, 'PLA'), 'PLA')
    const opened = openParcel(village, { ...before!, day: 5 })

    // 3. Check: half price and £7, on day 5 or 6. The third spool is free, silk is two prints, and it doubles the ticket
    expect([before!.deliveries[0]!.day, after!.deliveries[0]!.day, 500 - before!.cash]).toEqual([5, 6, 7 + 24 + 7])
    expect([spoolCosts(village, save, 'PLA'), spoolCosts(village, bought, 'PLA')]).toEqual([14, 0])
    expect([opened.finishes.silk, copySells(village, { item: 'dragon-eggs', finish: 'silk' })]).toEqual([2, 48])
  })
})
