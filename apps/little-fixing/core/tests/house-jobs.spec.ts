import type { Outcome, Page, PlasticId, Save, Thing } from '../src'
import { describe, expect, it } from 'vitest'
import { find, isDone, measured, passTime, playScene, press, printJob, ROOM_OF, rooms, sceneIn, talkTo, thingOf, village } from '../src'
import { fitted, saveWith } from './save-with'

/**
 * "I think the start is great." The gate handle, the printer feet, the shelf pegs and the shower bracket are played the way
 * they were before there was a bench, press for press.
 */

const DAY_AFTER = { day: 4, open: ['home', 'street'] as Save['open'], seen: ['first-morning', 'first-bed', 'first-wander'] }
const printer = rooms.bedroom.things.find(({ use }) => use.kind === 'printer' && use.slot === 0)!
const partThing = (id: string): Thing => rooms[ROOM_OF[id]!].things.find(thing => thing.id === thingOf(id))!

/**
 * How many presses each stage takes: one to talk to somebody or go up to something, one for each box of words, and one for
 * each choice on a page. Any page but the two there have always been is a mistake.
 */
function pressesFor(start: Save, id: string, plastic: PlasticId) {
  let save = start
  const pages: Page['kind'][] = []
  function count(outcome: Outcome, choices = 1): number {
    save = outcome.save
    if (outcome.then && outcome.then !== 'sit')
      pages.push(outcome.then.kind)
    return choices + outcome.says.length
  }
  const roll = 0.5
  const bex = [{ who: 'Bex' as const, at: partThing(id).at[0]! }]
  const scene = sceneIn(village, save, 'bedroom')

  const asking = scene ? count(playScene(village, save, scene), 0) : count(talkTo(village, save, 'Bex'))
  const measuring = count(press(village, save, { thing: partThing(id) }, roll, bex)) + count(measured(save, id), find(village, id).sizes.length)
  // The plastic, and then the button.
  const printing = count(press(village, save, { thing: printer }, roll)) + count(printJob(village, save, 'printer-1', id, plastic), 2)
  save = passTime(village, save, find(village, id).minutes)
  const takingIt = count(press(village, save, { thing: printer }, roll))
  const fitting = count(press(village, save, { thing: partThing(id) }, roll, bex))
  return { asking, measuring, printing, takingIt, fitting, pages, isDone: isDone(village, save, id), cash: save.cash - start.cash }
}

describe('the four jobs about your own house', () => {
  it('go from asking to fitted in the presses they have always taken, and pay what they always paid', () => {
    // 1. Set up: the first morning for the gate, and a few mornings later for the three upstairs
    const later = saveWith({ ...DAY_AFTER, fitted: fitted('gate-handle', 'radio-knob') })
    const butShelf = { ...later, fitted: { ...later.fitted, ...fitted('printer-feet') } }
    const butShower = { ...butShelf, fitted: { ...butShelf.fitted, ...fitted('shelf-pegs') } }

    // 2. Do one thing: do each of them from the words that ask for it to the click
    const jobs = {
      gate: pressesFor(saveWith(), 'gate-handle', 'ASA'),
      feet: pressesFor(later, 'printer-feet', 'TPU'),
      pegs: pressesFor(butShelf, 'shelf-pegs', 'PLA'),
      shower: pressesFor(butShower, 'shower-bracket', 'PETG'),
    }

    // 3. Check: stage by stage, and with only the two pages there were
    const pages = ['measure', 'printer']
    expect(jobs).toEqual({
      gate: { asking: 2, measuring: 3, printing: 5, takingIt: 2, fitting: 6, pages, isDone: true, cash: 5 },
      feet: { asking: 2, measuring: 3, printing: 4, takingIt: 2, fitting: 2, pages, isDone: true, cash: 0 },
      pegs: { asking: 2, measuring: 3, printing: 4, takingIt: 2, fitting: 3, pages, isDone: true, cash: 8 },
      shower: { asking: 2, measuring: 4, printing: 4, takingIt: 2, fitting: 3, pages, isDone: true, cash: 12 },
    })
  })
})
