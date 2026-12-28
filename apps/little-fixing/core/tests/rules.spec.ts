import type { Slip } from '../src/rules/deliveries'
import type { Rules, Save, Village } from '../src/rules/types'
import { describe, expect, it, vi } from 'vitest'
import { lightAt } from '../src/clock'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { boxesToday, morningBoxes } from '../src/rules/boxes'
import { buyGear, buySpool, gearCosts, spoolCosts } from '../src/rules/buying'
import { passTime, sleep } from '../src/rules/day'
import { openParcel, PATS_VAN, placeOrder } from '../src/rules/deliveries'
import { copySells } from '../src/rules/finishes'
import { fifthOff, stallDay } from '../src/rules/haggling'
import { helpers } from '../src/rules/helpers'
import { allHeard } from '../src/rules/house'
import { uses } from '../src/rules/items'
import { fit, isFreeToAsk } from '../src/rules/jobs'
import { boxUp } from '../src/rules/parcels'
import { BIG_PLATE, plateSize } from '../src/rules/printers'
import { isQuiet, printMinutes, saleMinutes, whyNot } from '../src/rules/printing'
import { STALL_SELLS } from '../src/rules/rewards'
import { newSave } from '../src/rules/save'
import { shellsEarned } from '../src/rules/shells'
import { stallIsOn } from '../src/rules/stall'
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
    carrying: { backpack: 3, bike: 6, lensPieces: 3 },
    printers: { nextSmallOneDearerBy: 50, travellingTakes: 200, travellingLongest: 30, plates: { small: 6, large: 9, smallWithReward: 7 } },
    boxes: {
      aDay: 2,
      secondFromParts: 3,
      withVisitors: 4,
      onMarketDay: 10,
      bookHolds: 3,
      first: [],
      small: { fewest: 9, most: 9 },
      large: { fromParts: 1, outOfAHundred: 100, fewest: 18, most: 18, fewestKinds: 2, mostKinds: 2, plastics: ['PLA'] },
      mostDraws: 60,
      senders: 24,
      boxingTakes: 1,
    },
    stall: { opens: 1000, closes: 1100, early: { opens: 600, closes: 650 }, step: { fromDay: 20, toldFrom: 15 }, sells: 6, fewestToTalk: 2, mostToTalk: 2, knocksOff: 50, watchers: 1 },
    board: { fromDay: 5, holds: 2, aDay: 1, onAThursday: 2, staysFor: 3, fewest: 2, most: 2, somethingSpecial: 0, finishEvery: 2, paysMore: 100, paysMoreForAFinish: 100 },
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

  it('changes how many boxes come, how many wait, and how long one takes to tape up', () => {
    // 1. Set up: a Monday, with nothing fitted, two parts, three, the train, and the market on a Friday
    const saves = [{}, { fitted: first(2) }, { fitted: first(3) }, { fitted: fitted('ticket-machine-gear') }, { fitted: fitted('lantern-clips'), day: 5 }].map(saveWith)
    const parcel = saveWith({ shelf: [{ part: 'gate-handle', plastic: 'ASA', for: 'box-1' }] })

    // 2. Do one thing: count what is due each morning, tape one up, and see what a Friday brings
    const boxes = saves.map(save => boxesToday(village, save))
    const packed = boxUp(village, parcel)
    const friday = morningBoxes(village, { ...saves[4]!, open: ['home', 'street'] })

    // 3. Check: two a day, and one, four and ten more. The book holds three, and the tape takes a minute
    expect(boxes).toEqual([2, 2, 3, 6, 12])
    expect([friday.boxes.length, packed.minute - parcel.minute]).toEqual([3, 1])
  })

  it('changes how big a plate is, and how much is in a box', () => {
    // 1. Set up: a village with only a small printer, one with a large one, and one with the reward from the works
    const large = { id: 'large', kind: 'large' as const, job: null }
    const saves = [{}, { printers: [large], fitted: first(1) }, { rewards: [BIG_PLATE] }].map(change => saveWith({ ...change, day: 2, open: ['home', 'street'] }))

    // 2. Do one thing: measure the plates, and see what is in the first box of the morning
    const sizes = saves.map(save => [plateSize(village, save, 'small'), plateSize(village, save, 'large')])
    const boxes = saves.map(save => morningBoxes(village, save).boxes[0]!)

    // 3. Check: the sizes and the numbers from the changed file, and with a large printer every box is a large one in PLA
    expect(sizes).toEqual([[6, 9], [6, 9], [7, 9]])
    expect(boxes.map(({ pieces, isLarge }) => [pieces.length, isLarge ?? false])).toEqual([[9, false], [18, true], [9, false]])
    expect(boxes[1]!.plastic).toBe('PLA')
  })

  it('changes the stall: its hours, how much goes, who stops, and how much comes off', () => {
    // 1. Set up: a Saturday on the pier, with ten dragon eggs in the box at £24 each
    const save = saveWith({ day: 6, fitted: fitted('stall-pegs'), stock: { 'dragon-eggs': 10 } })

    // 2. Do one thing: look at it a minute either side of each end, and see who comes
    const isOpen = [999, 1000, 1099, 1100].map(minute => stallIsOn({ ...save, minute }))
    const { talkers, quietly } = stallDay(village, save)

    // 3. Check: the changed hours, six out with two talking, one more for whoever is not sure, and half off
    expect(isOpen).toEqual([false, true, true, false])
    expect([STALL_SELLS, talkers.length, quietly.length]).toEqual([6, 2, 2])
    expect(talkers.map(({ others }) => others.length)).toEqual([1, 1])
    expect(fifthOff(24)).toBe(12)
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
