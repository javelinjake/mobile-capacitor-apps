import type { MapSet, Save, SetName } from '@ld/little-fixing-core'
import { everyPart, partsOf, PARTY, PARTY_ASKED, placeSets, questsIn, repairsOf, rewardWords, setOf, village, villages, villageStories } from '@ld/little-fixing-core'
import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { lineFor } from '@/features/notebook/down-the-line'
import { placesFor } from '@/features/notebook/places'
import { setPage } from '@/features/notebook/set-words'
import { newGame } from '@/game/store'
import { standInCanvas } from '../canvas'
import { railcarSave, RATTLING, villageSave } from '../down-the-line'
import { openPage } from '../page'

beforeEach(standInCanvas)
afterEach(cleanup)

const EVERYWHERE = village.areas.map(({ id }) => id)
/** All of these in, and made of what they should be. */
const fitted = (...ids: string[]): Save['fitted'] => Object.fromEntries(ids.map(id => [id, { day: 1, plastic: everyPart(village).find(part => part.id === id)!.plastic, pieces: 8 }]))
const idsIn = (set: SetName) => repairsOf(village, set).map(({ id }) => id)
const over = (set: SetName): Save['quests'] => Object.fromEntries(questsIn(village, set).map(({ id, steps, takenAwayBy = [] }) => [id, { step: steps.length, day: 1, answer: takenAwayBy[0] }]))

/** A place’s page, and what is written on each line of each list. An empty line is nothing at all. */
function openSet(set: MapSet, save: Partial<Save>) {
  openPage({ kind: 'set', set }, { save: { open: EVERYWHERE, hasTicket: true, ...save } })
  const lines = (label: string) => {
    const list = screen.queryByRole('list', { name: label })
    return list ? [...list.querySelectorAll('li:not(.sr-only)')].map(line => [...line.querySelectorAll('span:not(.lf-box)')].map(({ textContent }) => textContent).join(', ')) : null
  }
  return { repairs: lines('Repairs'), quests: lines('Side quests'), all: screen.getByRole('dialog').textContent! }
}

describe('a place’s page', () => {
  it('has a line for everything, and nothing on the ones nobody has mentioned', () => {
    // 1. Set up: at the harbour one thing is mended and one is in the notebook, and one side quest is going on
    const save: Partial<Save> = { fitted: fitted('hatch-catch'), asked: ['net-floats'], quests: { 'the-gull': { step: 1, day: 1 } } }

    // 2. Do one thing: open its page
    const { repairs, quests } = openSet('harbour', save)

    // 3. Check: what you know about by name, how it is getting on, and as many empty lines as there are things to come
    expect(repairs).toEqual(['Hatch catch, mended', 'Net floats, to do', ...Array.from({ length: 9 }, () => '')])
    expect(quests).toEqual([expect.stringMatching(/, going on$/), ...questsIn(village, 'harbour').slice(1).map(() => '')])
    screen.getByText('9 more that nobody has mentioned yet.')
  })

  it.each(['home', ...placeSets.map(({ id }) => id)] as SetName[])('never says what is still to come at %s', (set) => {
    // 1. Set up: a village where nobody has asked for anything
    const names = [...repairsOf(village, set).map(({ name }) => name), ...questsIn(village, set).map(({ id }) => id)]

    // 2. Do one thing: read its page
    const { all } = openSet(set, {})

    // 3. Check: not one name on it, nor what you will be given
    expect(names.filter(name => all.includes(name))).toEqual([])
    expect(Object.values(rewardWords).filter(({ after }) => all.includes(after))).toEqual([])
  })

  it('counts nothing that has cracked, and says which it is', () => {
    // 1. Set up: the hatch catch in the wrong plastic
    const save: Partial<Save> = { fitted: { ...fitted('hatch-catch', 'net-floats'), 'hatch-catch': { day: 1, plastic: 'PLA', pieces: 1 } } }

    // 2. Do one thing: open the page
    const { repairs } = openSet('harbour', save)

    // 3. Check: one of the two is to do again, and the number beside them has only the other
    expect(repairs!.slice(0, 2)).toEqual(['Hatch catch, to do again', 'Net floats, mended'])
    screen.getByText('1 of 11')
  })

  it('has the same number as the map, whatever is drooping', () => {
    // 1. Set up: everything in the village mended, and the first thing in every place in the wrong plastic
    const sets = ['home', ...placeSets.map(({ id }) => id)] as SetName[]
    const droops = sets.map(set => repairsOf(village, set)[0]!)
    const all = fitted(...sets.flatMap(idsIn))
    const save = { ...newGame(1).save, open: EVERYWHERE, hasTicket: true, fitted: { ...all, ...Object.fromEntries(droops.map(({ id, plastic }) => [id, { ...all[id]!, plastic: plastic === 'PLA' ? 'TPU' as const : 'PLA' as const }])) } }

    // 2. Do one thing: read the number on each page, and add up what the map says for the same place
    const onThePage = sets.map(set => setPage(save, set, 'street').repairsDone)
    const places = placesFor(village, save, 'street')
    const onTheMap = sets.map((set) => {
      const here = places.filter(({ id }) => setOf(id) === set)
      return `${here.reduce((sum, { mended }) => sum + mended, 0)} of ${here.reduce((sum, { parts }) => sum + parts, 0)}`
    })

    // 3. Check: one short in every place, on both
    expect(onThePage).toEqual(sets.map(set => `${idsIn(set).length - 1} of ${idsIn(set).length}`))
    expect(onTheMap).toEqual(onThePage)
  })

  it('says what you have got once it is all put right', () => {
    // 1. Set up: nothing left to do on the pier, and it has been noticed
    const save: Partial<Save> = { fitted: fitted(...everyPart(village).map(({ id }) => id)), quests: over('pier'), rewards: ['painted-sign'] }

    // 2. Do one thing: open its page
    const { repairs, quests } = openSet('pier', save)

    // 3. Check: no empty lines, and the sign with what it does
    expect([...repairs!, ...quests!].filter(line => line === '')).toEqual([])
    screen.getByText('A sign for your stall. It sells 20 things in an evening.')
  })

  it('says why it is shut, and leaves the line about what you get empty until you have been', () => {
    // 1. Set up: only your own place and the high street are open
    openSet('harbour', { open: ['home', 'street'], hasTicket: false })

    // 2. Do one thing: read it
    const page = within(screen.getByRole('dialog'))

    // 3. Check: the reason, and an empty line
    page.getByText('Closed. It needs the tram lever.')
    page.getByRole('img', { name: 'Nothing written here yet' })
  })

  it('has three things to come at your own house, and a hint about only the next', () => {
    // 1. Set up: four things mended at home, and the shelf is up
    openSet('home', { fitted: fitted(...idsIn('home').slice(0, 4)), rewards: ['home-shelf'], seen: ['reward-home-shelf'] })

    // 2. Do one thing: read what is under each number
    const steps = ['With 4 put right', 'With 8 put right', 'With all 12 put right'].map(name => screen.getByRole('heading', { name }).nextElementSibling)

    // 3. Check: the first is yours, the second is a hint and the last is an empty line
    expect(steps.map(line => line!.textContent)).toEqual([rewardWords['home-shelf'].after, rewardWords['airing-cupboard'].before, ''])
  })

  it('has a line for a noise you have heard at home, which says where it came from and not what it is', () => {
    // 1. Set up: the kettle heard and looked at, the curtain and the plug only heard, and nothing yet from the front door
    const save: Partial<Save> = { day: 30, fitted: fitted('gate-handle'), asked: ['kettle-lid-knob'], seen: ['heard-kettle-lid-knob', 'heard-curtain-rail-end', 'heard-bath-plug'] }

    // 2. Do one thing: open your house’s page
    const { repairs } = openSet('home', save)

    // 3. Check: the kettle by name, two places to go and look, and an empty line for each of the rest
    expect(repairs!.filter(Boolean)).toEqual(['Gate handle, mended', 'Kettle lid knob, to do', 'Something in your room, to look at', 'Something in the bathroom, to look at'])
    expect(repairs!.filter(line => line === '')).toHaveLength(8)
  })

  it('does not say everybody came round until they have', () => {
    // 1. Set up: all twelve mended, before the evening they come and after it
    const save: Save = { ...newGame(1).save, fitted: fitted(...idsIn('home')), rewards: ['home-shelf', 'airing-cupboard', 'housewarming'] }

    // 2. Do one thing: read the last line of the page when nobody has said anything, when Bex has asked them, and once they have been
    const last = [[], [PARTY_ASKED], [PARTY_ASKED, PARTY]].map(seen => setPage({ ...save, seen }, 'home', 'bedroom').gifts.at(-1)!.words)

    // 3. Check: Bex and her mugs, and then what it was like
    const { before, after } = rewardWords.housewarming
    expect(last).toEqual([before, before, after])
  })
})

describe('the page of a village down the line', () => {
  const { gift } = villageStories['much-rattling']

  it('has a line for each of the eleven, like any other place, and what you know about it', () => {
    // 1. Set up: three jobs done, a fourth in your notebook, and one of the three in the wrong plastic
    const mended = railcarSave(3)
    const [first] = partsOf(RATTLING)
    const save = { ...mended, asked: ['teapot-lid-ring'], fitted: { ...mended.fitted, [first!]: { ...mended.fitted![first!]!, plastic: 'TPU' as const } } }

    // 2. Do one thing: open its page
    const { repairs, all } = openSet('much-rattling', save)

    // 3. Check: the four by name, an empty line for each of the seven to come, the trouble it is in, a hint, and no side quests of its own
    expect(repairs!.filter(Boolean)).toEqual(['Cup rail caps, to do again', 'Teapot lid ring, to do', 'Window wedges, mended', 'Drum foot, mended'])
    expect(repairs!.filter(line => line === '')).toHaveLength(7)
    expect([villageStories['much-rattling'].known.before, gift.before].filter(words => !all.includes(words))).toEqual([])
    expect(screen.queryByRole('list', { name: 'Side quests' })).toBeNull()
  })

  it.each(villages)('has the same number as the map and the railcar have for $name, whatever is drooping', ({ id }) => {
    // 1. Set up: all eleven in, with one of them in the wrong plastic, and with none
    const done = { ...newGame(1).save, ...villageSave(id) }
    const [first] = repairsOf(village, id)
    const saves = [{ ...done, fitted: { ...done.fitted, [first!.id]: { ...done.fitted[first!.id]!, plastic: first!.plastic === 'PLA' ? 'TPU' as const : 'PLA' as const } } }, done]

    // 2. Do one thing: read both numbers for each
    const numbers = saves.map(save => [setPage(save, id, 'street').repairsDone, lineFor(save, 'street').find(stop => stop.id === id)!.mended])

    // 3. Check: ten on both, and then all of them
    expect(numbers).toEqual([['10 of 11', '10 of 11 mended'], ['11 of 11', 'All 11 mended']])
  })

  it('leaves it to them to say what you have got, in the last scene, and has it written down after that', () => {
    // 1. Set up: all eleven done and the table yours, before the clock has struck with everybody there, and after
    const save = { ...newGame(1).save, ...railcarSave(11), rewards: ['lane-stall'] }
    const seen = [...save.seen, 'did-it-strike', 'that-was-it']

    // 2. Do one thing: read the last line of the page, and the first, each time
    const pages = [seen, [...seen, 'much-rattling-mended']].map(told => setPage({ ...save, seen: told }, 'much-rattling', 'street'))

    // 3. Check: where they are all waiting for you, with only a hint, and then how it is these days, with all of it
    expect(pages.map(({ known, gifts }) => [known, gifts[0]!.words])).toEqual([
      ['Everybody’s out by the clock tower.', gift.before],
      [villageStories['much-rattling'].known.after, gift.after],
    ])
  })

  it('says when the railcar next goes, if it has stopped for the day', () => {
    // 1. Set up: half past seven in the evening, in the station yard
    const save = { ...newGame(1).save, ...railcarSave(3, { minute: 19 * 60 + 30 }) }

    // 2. Do one thing: read the page
    const { shut, ride } = setPage(save, 'much-rattling', 'station')

    // 3. Check: when, and no way to ride until then
    expect([shut, ride]).toEqual([['The next one out is at 8:00am.'], null])
  })
})
