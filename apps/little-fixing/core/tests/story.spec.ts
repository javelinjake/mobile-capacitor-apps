import type { Line, Save, Scene, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { aCopy, announcements, aThing, bigDays, chats, customers, everyPart, fill, find, hasStory, houseSteps, idle, LONGEST_LINE, noteFor, orderNotes, partWords, placeSets, playScene, scenes, stallDay, theLight, told, village, villageCustomers, villageOfPerson, villageStories, whoStops } from '../src'
import { everywhere, fitted, printers, saveWith } from './save-with'
import { script } from './story-script'

const joined = (lines: Line[]) => lines.map(({ words }) => words).join(' ')
const scene = (id: string) => scenes.find(candidate => candidate.id === id)!
const isDue = (id: string, save: Save) => scene(id).when(village, save)
const allParts = village.parts.map(({ id }) => id)
const everyJob = everyPart(village)
const allBut = (...parts: string[]) => fitted(...allParts.filter(id => !parts.includes(id)))
const people = Object.keys(idle) as Who[]
/** Day 40 is a Friday. The lighthouse was lit long ago, and every scene but these has played. */
function theEnd(...unseen: string[]) {
  return saveWith({
    day: 40,
    open: everywhere,
    hasTicket: true,
    place: 'works-2',
    printers: printers(12),
    fitted: fitted(...everyJob.map(({ id }) => id)),
    seen: scenes.map(({ id }) => id).filter(id => !unseen.includes(id)),
  })
}

const longest = (words: string[]) => words.reduce((best, word) => word.length > best.length ? word : best, '')
const names = [...everyJob, ...village.everyday, ...village.gear, ...village.places].map(({ name }) => name)
const TEN_DAYS = Array.from({ length: 10 }, (_, day) => day)
const carries = Object.values(partWords).map(({ carry }) => carry).sort((a, b) => b.length - a.length)
const things = [...everyJob, ...village.everyday].flatMap(item => [aThing(item), ...village.finishes.map(finish => aCopy(item, finish))])
const name = longest(names)
const who = longest(people)

/** Every function in `told`, given the longest name and the biggest number it could ever be given. */
const tries: Record<string, () => Line[][]> = {
  readyThisMorning: () => [1, 24].map(told.readyThisMorning),
  printStarted: () => [59, 119, 360].map(minutes => told.printStarted(name, 'Nylon', minutes)),
  printerRunning: () => [0.2, 60, 119, 360].map(minutes => told.printerRunning(name, minutes)),
  printerBeeps: () => [420, 719, 1499].map(minute => told.printerBeeps({ minute })),
  printFinished: () => [told.printFinished(name)],
  pickedUp: () => carries.slice(0, 8).map((_, index) => told.pickedUp(carries.slice(0, index + 1))),
  boxedUp: () => [1, 8].map(count => told.boxedUp(count, true)),
  packedForYou: () => [1, 8].map(told.packedForYou),
  patTakes: () => [1, 8].flatMap(count => [0, 1, 2, 3, 4].map(day => told.patTakes(count, day))),
  leftOnTheScale: () => [1, 8].map(told.leftOnTheScale),
  posted: () => [told.posted(9999)],
  mendedAgain: () => carries.map(told.mendedAgain),
  anotherPlease: () => carries.flatMap(carry => TEN_DAYS.map(day => [{ who: null, words: told.anotherPlease(carry, day) }])),
  anotherGiven: () => TEN_DAYS.map(day => [{ who: null, words: told.anotherGiven(day) }]),
  pieceIn: () => [1, 7].map(told.pieceIn),
  paid: () => [told.paid(who, 9999)],
  leftForYou: () => [told.leftForYou(9999)],
  stallPacked: () => [0, 9999].map(money => told.stallPacked(money, who)),
  laneShut: () => [told.laneShut('Wednesday', '11:00am to 10:00pm')],
  laneEmpty: () => [told.laneEmpty(who)],
  onThePegboard: () => [0, 1, 59].map(told.onThePegboard),
  spoolBought: () => [told.spoolBought('Nylon', 9)],
  spoolForACard: () => [told.spoolForACard('Nylon')],
  ordered: () => ['tomorrow', 'on Wednesday'].map(told.ordered),
  cannotAfford: () => [told.cannotAfford(name)],
  isAsking: () => [told.isAsking(who)],
  // Wednesday is the longest a day of the week gets, and a whole week away it is next Wednesday.
  sleepInUntil: () => [1, 2, 3].flatMap(day => [[true, true], [false, true], [true, false], [false, false]].map(([keeps, isKerbDay]) => [{ who: null, words: told.sleepInUntil(day, day === 3 ? 10 : 3, keeps, isKerbDay) }])),
  nothingUntil: () => [true, false].map(keeps => [{ who: null, words: told.nothingUntil(3, 10, keeps) }]),
  stepShut: () => [told.stepShut('12:30am to 12:30pm')],
  stallEarlyForIt: () => [told.stallEarlyForIt(1439, 1439)],
  stepEarlyForIt: () => [told.stepEarlyForIt(1439, 1439)],
  stepEarly: () => [told.stepEarly(longest(bigDays.map(({ name }) => name)), 1439, 1439)],
  stallEarly: () => [told.stallEarly(longest(bigDays.map(({ name }) => name)), 1439, 1439)],
  sleptIn: () => [1, 2, 3, 4, 5, 6, 7].map(told.sleptIn),
  weatherThisMorning: () => Array.from({ length: 84 }, (_, index) => told.weatherThisMorning({ seed: 1, day: index + 1 })),
}
/** These give back a bit of a sentence, or a person, and not a line. */
const NOT_LINES = ['dayOutside', 'howLong', 'isOrAre', 'onThatDay', 'untilWhen', 'whoCarries']

/** Every line there is, with where it came from. */
function everything(): { from: string, words: string }[] {
  const from = (where: string, words: string[]) => words.map(entry => ({ from: where, words: entry }))
  const lines = (where: string, says: Line[]) => from(where, says.map(({ words }) => words))
  const { first, changes, placeBought, gearBought, weatherLines, ...rest } = told
  return [
    ...Object.entries(partWords).flatMap(([id, { asks, fitted: goesIn, watching: _, ...others }]) => [...lines(id, asks), ...lines(id, goesIn), ...from(id, Object.values(others))]),
    ...Object.entries(idle).flatMap(([id, says]) => from(id, says.map(line => line.says))),
    ...scenes.flatMap(({ id, says, leads }) => [...lines(id, says), ...from(id, leads ? [leads] : [])]),
    ...[...chats, ...announcements].flatMap(({ id, says }) => lines(id, says)),
    ...Object.entries(villageStories).flatMap(([id, { known, gift, finale }]) => [...from(id, [...Object.values(known), ...Object.values(gift)]), ...lines(id, finale)]),
    ...[...customers, ...villageCustomers].flatMap(({ id, says, does, best, other }) => from(id, [says, does, best, other].map(words => fill(words, { thing: longest(things), who })))),
    ...orderNotes.flatMap(({ from: sender, note }) => from(sender, [sender, note ?? sender])),
    ...[first, changes, placeBought, gearBought, weatherLines].flatMap(group => Object.entries(group)).flatMap(([id, says]) => lines(id, says)),
    ...Object.entries(rest).flatMap(([id, says]) => Array.isArray(says) ? lines(id, says) : []),
    ...Object.entries(tries).flatMap(([id, run]) => run().flatMap(says => lines(id, says))),
  ]
}

describe('the words for the 60 parts', () => {
  it('are the spec’s own, for asking and for when it goes in, and every other part has some too', () => {
    // 1. Set up: the script, less Ida's first words, which she says when you walk into the dome. A village has its words in one place of its own
    const { 'telescope-focus-knob': knob, ...others } = script
    const atHome = Object.keys(partWords).filter(id => !village.extras.some(extra => extra.id === id))

    // 2. Do one thing: read what is said about every part
    const wrong = Object.entries(others).filter(([id, [asks, goesIn]]) => !joined(partWords[id]!.asks).startsWith(asks) || !joined(partWords[id]!.fitted).includes(goesIn))

    // 3. Check: nobody is missing and nothing has drifted
    expect(atHome.sort()).toEqual([...allParts].sort())
    expect(Object.keys(partWords).sort()).toEqual(everyJob.map(({ id }) => id).sort())
    expect(Object.keys(script).sort()).toEqual([...allParts].sort())
    expect(wrong).toEqual([])
    expect(joined(partWords['telescope-focus-knob']!.asks)).toContain(knob![0])
    expect(joined(scene('meeting-ida').says)).toMatch(new RegExp(`^${knob![1]}`))
  })

  it('are only ever said by somebody who is there, starting with whoever asked', () => {
    // 1. Set up: every part, with who asked and who came to watch
    const parts = everyJob.map(({ id, who: asker }) => ({ id, asker, words: partWords[id]! }))

    // 2. Do one thing: look for a voice from nowhere, and for somebody else getting in first
    const nowhere = parts.filter(({ asker, words }) => [...words.asks, ...words.fitted].some(line => line.who && line.who !== asker && !words.watching?.includes(line.who)))
    const tooSoon = parts.filter(({ asker, words }) => ![asker, null].includes(words.fitted[0]!.who))

    // 3. Check: there is neither
    expect(nowhere.map(({ id }) => id)).toEqual([])
    expect(tooSoon.map(({ id }) => id)).toEqual([])
  })

  it('never disagree with the callipers, or give away a plastic', () => {
    // 1. Set up: every size anybody mentions in figures
    const said = Object.entries(partWords).flatMap(([id, words]) => [...JSON.stringify(words).matchAll(/([\d.]+) mm/g)].map(([, mm]) => ({ id, mm: Number(mm) })))

    // 2. Do one thing: look each one up in the village
    const wrong = said.filter(({ id, mm }) => !find(village, id).sizes.some(size => size.mm === mm))

    // 3. Check: the gate and the note are right, and no plastic is named but the nylon Dov is selling
    expect(said.map(({ id }) => id).sort()).toEqual(['gate-handle', 'telescope-focus-knob'])
    expect(wrong).toEqual([])
    expect(everything().filter(({ from, words }) => partWords[from] && /PLA|PETG|TPU|ASA/.test(words))).toEqual([])
  })

  it('hand over the drawing in four quarters, and Len’s is the first word of a lighthouse', () => {
    // 1. Set up: the four who kept a piece, and everybody who can be met before the tram runs
    const quarters = ['tram-lever', 'lantern-clips', 'ticket-machine-gear', 'fair-organ-keys']
    const early = village.parts.filter(({ id, area }) => ['home', 'street'].includes(area) && id !== 'tram-lever')

    // 2. Do one thing: find who hands you a torn quarter, and who says the word lighthouse too soon
    const handed = allParts.filter(id => partWords[id]!.fitted.some(({ who: speaker, words }) => !speaker && words.includes('torn quarter of')))
    const spoiled = early.filter(({ id }) => JSON.stringify(partWords[id]).includes('lighthouse'))

    // 3. Check: those four and nobody else, and the light is said to be out
    expect(handed.sort()).toEqual(quarters.sort())
    expect(spoiled).toEqual([])
    expect(joined(partWords['tram-lever']!.fitted)).toMatch(/lighthouse.*dark/)
  })
})

describe('every line', () => {
  it('fits the speech box, with the longest name it could be given', () => {
    // 1. Set up: every function in `told`, so a new one cannot be left out
    const functions = Object.entries(told).filter(([id, value]) => typeof value === 'function' && !NOT_LINES.includes(id)).map(([id]) => id)
    expect(Object.keys(tries).sort()).toEqual(functions.sort())

    // 2. Do one thing: measure everything anybody can say
    const tooLong = everything().filter(({ words }) => words.length > LONGEST_LINE || words.trim().length === 0)

    // 3. Check: nothing is over 110, and nothing is empty
    expect(everything().length).toBeGreaterThan(700)
    expect(tooLong).toEqual([])
  })

  it('has curly quotes, no em dashes, and no gap left for a name', () => {
    // 1. Set up: everything anybody can say, filled in
    const lines = everything()

    // 2. Do one thing: look for a straight quote, a dash, a double space or a hole
    const untidy = lines.filter(({ words }) => /['"`—–{}]| {2}|undefined|NaN/.test(words))

    // 3. Check: there are none, and the lines were really read
    expect(untidy).toEqual([])
    expect(lines.some(({ words }) => words.includes('’'))).toBe(true)
  })

  it('has an id of its own when a save remembers it', () => {
    // 1. Set up: scenes and tram conversations are remembered in the same list
    const remembered = [...scenes, ...chats].map(({ id }) => id)

    // 2. Do one thing: take out the repeats, there and among the customers
    const unique = [new Set(remembered).size, new Set([...customers, ...villageCustomers].map(({ id }) => id)).size]

    // 3. Check: there were none
    expect(unique).toEqual([remembered.length, customers.length + villageCustomers.length])
  })
})

describe('what everybody says when nobody needs you', () => {
  it('is three things on the first day, and something new by the end', () => {
    // 1. Set up: a new game, and one with everything done
    const saves = [saveWith(), theEnd()]

    // 2. Do one thing: ask everybody what counts in each
    const [early, late] = saves.map(save => people.map(person => idle[person].filter(({ when }) => !when || when(village, save))))

    // 3. Check: at least three each to begin with and at the end, though not always the same three, and the newest has changed for all of them
    expect(people.filter(person => !villageOfPerson(person))).toHaveLength(20)
    expect([...early!, ...late!].filter(lines => lines.length < 3)).toEqual([])
    expect(people.filter((_, index) => early![index]!.at(-1) === late![index]!.at(-1))).toEqual([])
  })
})

describe('the scenes', () => {
  const speakers = ({ says }: Scene) => says.flatMap(({ who: speaker }) => speaker ?? [])

  it('happen somewhere, with everybody who speaks there', () => {
    // 1. Set up: every scene, with whoever is called to it
    const stages = scenes.map(one => ({ ...one, there: [one.with, ...one.cast ?? []] }))

    // 2. Do one thing: look for one that can never play, and for somebody speaking who was not called
    const lost = stages.filter(({ rooms, with: whom }) => !rooms && !whom)
    const missing = stages.filter(one => speakers(one).some(speaker => !one.there.includes(speaker)))

    // 3. Check: there is neither
    expect(lost.map(({ id }) => id)).toEqual([])
    expect(missing.map(({ id }) => id)).toEqual([])
  })

  it('start with the first morning and nothing else', () => {
    // 1. Set up: a brand new game
    const save = saveWith()

    // 2. Do one thing: see what is due
    const due = scenes.filter(({ when }) => when(village, save)).map(({ id }) => id)

    // 3. Check: only Bex, asking about the gate
    expect(due).toEqual(['first-morning'])
    expect(scene('first-morning').says).toEqual(partWords['gate-handle']!.asks)
  })

  it('have Len hold the ticket out, put it away, and take you aboard', () => {
    // 1. Set up: the lever is on, and then you say not today, and then you have the ticket after all
    const lever = saveWith({ day: 3, open: ['home', 'street', 'harbour'], fitted: fitted('gate-handle', 'radio-knob', 'tram-lever') })
    const refused = { ...lever, seen: ['len-ticket'] }
    const bought = { ...refused, hasTicket: true }

    // 2. Do one thing: see which of the three is due in each
    const due = [lever, refused, bought].map(save => ['len-ticket', 'len-pocket', 'len-aboard'].filter(id => !save.seen.includes(id) && isDue(id, save)))

    // 3. Check: one at a time, in that order, and only the first opens the ticket page
    expect(due).toEqual([['len-ticket'], ['len-pocket'], ['len-aboard']])
    expect(scenes.filter(({ opens }) => opens?.kind === 'ticket').map(({ id }) => id)).toEqual(['len-ticket'])
  })

  it('put the drawing together only when you have all four quarters', () => {
    // 1. Set up: everybody but one of the four, each way round, and then all of them
    const quarters = ['tram-lever', 'lantern-clips', 'ticket-machine-gear', 'fair-organ-keys']
    const missingOne = quarters.map(id => saveWith({ fitted: fitted(...quarters.filter(other => other !== id)) }))

    // 2. Do one thing: ask whether it is due
    const due = [...missingOne, saveWith({ fitted: fitted(...quarters) })].map(save => isDue('the-drawing', save))

    // 3. Check: only the last, and the torn words join up
    expect(due).toEqual([false, false, false, false, true])
    expect(joined(partWords['ticket-machine-gear']!.fitted)).toContain('NOT TO BE.')
    expect(joined(partWords['fair-organ-keys']!.fitted)).toContain('HURRIED.')
    expect(joined(scene('the-drawing').says)).toContain('NOT TO BE HURRIED')
  })

  it('let the note ask, because nobody can walk up to Ida yet', () => {
    // 1. Set up: October, with a shop, a ticket and the works open, before the drawers have handles and after
    const works = saveWith({ day: 40, open: everywhere, hasTicket: true, place: 'shop', fitted: fitted('works-door-crank') })
    const drawers = { ...works, fitted: { ...works.fitted, ...fitted('pattern-drawer-pulls') } }

    // 2. Do one thing: read it, when it is there
    const due = [works, drawers].map(save => isDue('the-note', save))
    const { save: read } = playScene(village, drawers, scene('the-note'))

    // 3. Check: only once the drawers are open, and then the knob is in the notebook and the note is not read again
    expect(due).toEqual([false, true])
    expect(read.asked).toEqual(['telescope-focus-knob'])
    expect(isDue('the-note', read)).toBe(false)
  })

  it('have Pat let on about Ida between the note and the hill', () => {
    // 1. Set up: before the note, with it in the notebook, with the knob made, and with Ida down the hill
    const saves = [
      saveWith(),
      saveWith({ asked: ['telescope-focus-knob'] }),
      saveWith({ fitted: fitted('telescope-focus-knob') }),
      saveWith({ fitted: fitted('telescope-focus-knob', 'walking-stick-foot') }),
    ]

    // 2. Do one thing: ask Pat each time
    const due = saves.map(save => isDue('pat-knew', save))

    // 3. Check: only while it is still a secret, and there is something to keep secret
    expect(due).toEqual([false, true, true, false])
    expect(joined(scene('pat-knew').says)).toContain('I promised I wouldn’t say. I’ve been bursting for twenty-two years.')
  })

  it('send a different person up the lighthouse with each piece', () => {
    // 1. Set up: a piece in your hands, with none to seven already in
    const piece = { part: 'lens-gear', plastic: 'Nylon' as const }
    const climbs = Array.from({ length: 8 }, (_, pieces) => saveWith({ carrying: [piece], fitted: { 'lens-gear': { day: 1, plastic: 'Nylon', pieces } } }))

    // 2. Do one thing: see who is due on the stairs each time, and with empty hands
    const due = climbs.map(save => scenes.filter(({ id, when }) => id.startsWith('carry-') && when(village, save)))
    const empty = climbs.flatMap(save => scenes.filter(({ id, when }) => id.startsWith('carry-') && when(village, { ...save, carrying: [] })))

    // 3. Check: the spec's eight, in order, the same ones who walk up with you, and nobody without a piece
    expect(due.map(([one]) => one!.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map(number => `carry-${number}`))
    expect(due.map(found => found.flatMap(speakers))).toEqual([['Bex'], ['Len'], ['Pat'], ['Olwen'], ['Arthur'], ['Wren'], ['Noor'], ['Ida']])
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(told.whoCarries)).toEqual(['Bex', 'Len', 'Pat', 'Olwen', 'Arthur', 'Wren', 'Noor', 'Ida', null])
    expect(empty).toEqual([])
  })

  it('run the last tram the night the light comes back, and the next morning like any other', () => {
    // 1. Set up: seven pieces in, then all eight on that night, then the day after
    const seven = saveWith({ day: 26, fitted: { ...allBut('lens-gear'), 'lens-gear': { day: 26, plastic: 'Nylon', pieces: 7 } } })
    const night = { ...seven, fitted: { ...seven.fitted, 'lens-gear': { day: 26, plastic: 'Nylon' as const, pieces: 8 } } }
    const morning = { ...night, day: 27 }

    // 2. Do one thing: see which of the ending is due each time
    const due = [seven, night, morning].map(save => ['the-light', 'last-tram', 'morning-after'].filter(id => isDue(id, save)))

    // 3. Check: nothing before the last piece, and the last tram only that night
    expect(due).toEqual([[], ['the-light', 'last-tram'], ['the-light', 'morning-after']])
  })

  it('say the spec’s own words when it matters most', () => {
    // 1. Set up: the script for the mark, the door, the drawers, Ida, the kettle and the light
    const lines: Record<string, string[]> = {
      'music-box-key': ['Turn it over, would you? There’s a little mark.', 'M F.', 'Everything used to have that on it. One stopped noticing.'],
      'works-door-crank': ['It’s actually moving. Er. Bex? Are you all right?', 'That’s my name. On the wall. That’s my actual name.', 'Mum said Nan worked in an office.'],
      'pattern-drawer-pulls': ['They’re all signed. Every drawing. I.M. That’s my nan.', 'Eight millimetres. She drew our gate handle.', 'I’m fine. It’s dusty in here. You’re dusty.'],
      'telescope-focus-knob': ['No need to knock.”', 'That’s the same writing. That ink’s not even old.'],
      'meeting-ida': ['You’ve got tall.', 'You’ve got a telescope.', 'Everyone was so kind. That was the worst part.', 'I’d have liked a postcard.', 'I wrote you one every week. They’re in the drawer. It’s quite a big drawer.'],
      'coming-down': ['You took your time.', 'Kettle on?', 'It’s been on since 2004.'],
      'the-light': ['Give it a minute. It’s been a while.', 'The lens turns.', 'I was six, last time that was lit.', 'I thought they’d just stopped wanting anyone to find us.', 'It’s a good gear, that.'],
    }

    // 2. Do one thing: read each scene, or the part it goes with, and note where every line comes
    const places = Object.entries(lines).map(([id, words]) => {
      const says = partWords[id] ? joined([...partWords[id].asks, ...partWords[id].fitted]) : joined([...scene(id).says, ...(id === 'the-light' ? theLight : [])])
      return words.map(entry => says.indexOf(entry))
    })

    // 3. Check: every line is there, and in the right order
    expect(places.flat()).not.toContain(-1)
    expect(places).toEqual(places.map(found => [...found].sort((a, b) => a - b)))
  })

  it('have Tomasz miss the train only when there is one to miss, or it has gone', () => {
    // 1. Set up: his whistle is mended: on the day of the very first train, and with one at the platform on a later day, and gone
    const save = theEnd('tomasz-stays')
    const first = { ...save, fitted: { ...save.fitted, 'ticket-machine-gear': { ...save.fitted['ticket-machine-gear']!, day: save.day } } }
    const times = [{ ...first, minute: 15 * 60 }, { ...save, minute: 15 * 60 }, { ...save, minute: 16 * 60 }]

    // 2. Do one thing: see when it is due
    const due = times.map(time => isDue('tomasz-stays', time))

    // 3. Check: the first train leaves as he says so, and after that he waits until it is out of the way
    expect(due).toEqual([true, false, true])
  })

  it('all have their day', () => {
    // 1. Set up: a finished village, thanked for all of it, on a Tuesday at noon and in the evening, for the scenes that are left by then. The one after the party is for after the party, and the one about the gate is for before they have made it up
    const rare = ['after-the-housewarming', 'about-a-gate', 'first-morning', 'the-note', 'len-ticket', 'len-pocket', 'pat-knew', 'the-dark-lens', 'last-tram']
    const save = { ...theEnd('after-the-housewarming'), day: 37, minute: 21 * 60, rewards: [...houseSteps, ...placeSets].map(({ reward }) => reward) }
    const noon = { ...save, minute: 12 * 60 }

    // 2. Do one thing: find any that is still not due
    const never = scenes.filter(({ id, when }) => !rare.includes(id) && !id.startsWith('carry-') && !when(village, save) && !when(village, noon))
    const onWednesday = isDue('lall-tuesday', { ...save, day: 38 })
    const sittings = [9, 10, 14, 15].map(hour => isDue('sunita-canteen', { ...save, minute: hour * 60 }))

    // 3. Check: there are none, Mrs Lall only plays it on a Tuesday, and Sunita’s first sitting is not before ten or after three
    expect(never.map(({ id }) => id)).toEqual([])
    expect(onWednesday).toBe(false)
    expect(sittings).toEqual([false, true, true, false])
  })
})

describe('the tram, the stall and the boxes', () => {
  it('have ten conversations, by Len and whoever is on board', () => {
    // 1. Set up: the first ride there ever is
    const save = saveWith({ hasTicket: true, fitted: fitted('gate-handle', 'radio-knob', 'tram-lever') })

    // 2. Do one thing: find who speaks without being on board, and what can be heard already
    const stowaways = chats.filter(({ riders, says }) => says.some(({ who: speaker }) => !speaker || (speaker !== 'Len' && !riders.includes(speaker))))
    const already = chats.filter(({ when }) => !when || when(village, save))

    // 3. Check: ten, nobody is missing, and there is something to hear from the start, but not everything
    expect(chats).toHaveLength(10)
    expect(stowaways.map(({ id }) => id)).toEqual([])
    expect(already).toHaveLength(4)
  })

  it('never put somebody on the tram before they could be there', () => {
    // 1. Set up: the pier shut and Ida’s stick mended but Ida still on her way down, and then both of them out and about
    const shut = saveWith({ hasTicket: true, fitted: fitted('tram-lever', 'ticket-machine-gear', 'walking-stick-foot') })
    const out = saveWith({ ...shut, fitted: allBut(), seen: ['first-train', 'coming-down'] })

    // 2. Do one thing: see which of the three about them can be heard
    const heard = [shut, out].map(save => ['half-price', 'stepping-round', 'the-squeak'].filter(id => chats.find(chat => chat.id === id)!.when!(village, save)))

    // 3. Check: none, and then all three
    expect(heard).toEqual([[], ['half-price', 'stepping-round', 'the-squeak']])
  })

  it('never send the same customer twice, or tell somebody it was made for them', () => {
    // 1. Set up: a hundred Saturdays with a full box, before you have been any further than the high street
    const stock = Object.fromEntries([...village.parts.filter(({ pieces }) => !pieces), ...village.everyday].map(({ id }) => [id, 1]))
    const saturdays = Array.from({ length: 100 }, (_, seed) => saveWith({ seed, day: 13, open: ['home', 'street'], stock }))

    // 2. Do one thing: see who stops each time
    const evenings = saturdays.map((save) => {
      const { talkers } = stallDay(village, save)
      return talkers.map(({ item }, index) => ({ item, customer: whoStops(village, save, talkers)[index]! }))
    })

    // 3. Check: different people every time, never Ines or anybody else you could not have met, and never their own thing
    const names = new Set(evenings.flat().map(({ customer }) => customer.name))
    expect(evenings.filter(evening => new Set(evening.map(({ customer }) => customer.name)).size !== evening.length)).toEqual([])
    expect(evenings.flat().filter(({ customer }) => customer.name === 'Ines')).toEqual([])
    expect(evenings.flat().filter(({ item, customer }) => hasStory(village, item) && find(village, item).who === customer.name)).toEqual([])
    expect(['Len', 'Mrs Lall', 'Marta', 'Sunita', 'Wren'].filter(name => !names.has(name))).toEqual([])
    expect(['Olwen', 'Mags', 'Mr Cole', 'Arthur'].filter(name => names.has(name))).toEqual([])
  })

  it('have Ines at the stall once her train is in', () => {
    // 1. Set up: a collector every Saturday for ten weeks, before and after the ticket machine
    const collector = { item: 'dragon-eggs', kind: 'collector' as const }
    const saves = [saveWith(), saveWith({ fitted: fitted('ticket-machine-gear') })]

    // 2. Do one thing: see who stops
    const stops = saves.map(save => Array.from({ length: 10 }, (_, week) => whoStops(village, { ...save, day: 13 + week * 7 }, [collector])[0]!.name).includes('Ines'))

    // 3. Check: it is only her the second time
    expect(stops).toEqual([false, true])
  })

  it('take it in turns at the stall, so nobody says the same thing to you two weeks running', () => {
    // 1. Set up: a year of Saturdays with everywhere open, and six people every time, which is as many as there ever are
    const kinds = ['neighbour', 'bargain', 'collector', 'unsure', 'neighbour', 'collector'] as const
    const year = Array.from({ length: 52 }, (_, week) => saveWith({ day: 13 + week * 7, open: everywhere, hasTicket: true, fitted: fitted('ticket-machine-gear') }))

    // 2. Do one thing: see who stops
    const evenings = year.map(save => whoStops(village, save, kinds.map(kind => ({ item: 'dragon-eggs', kind }))).map(({ id }) => id))

    // 3. Check: nobody comes back as the same kind within the next two weeks, and all 32 have been by Christmas
    const again = evenings.flatMap((ids, week) => ids.filter(id => [...evenings[week + 1] ?? [], ...evenings[week + 2] ?? []].includes(id)))
    expect(again).toEqual([])
    expect(new Set(evenings.flat()).size).toBe(customers.length)
  })

  it('call everything by one of its name', () => {
    // 1. Set up: one of a kind, a set, some feet, and the three that need a word of their own
    const ids = ['music-box-key', 'cup-hooks', 'printer-feet', 'missing-f', 'cable-clips', 'dragon-eggs']

    // 2. Do one thing: say each in a sentence
    const said = ids.map(id => aThing([...village.parts, ...village.everyday].find(item => item.id === id)!))

    // 3. Check: "it" would be right for every one
    expect(said).toEqual(['a music box key', 'a set of cup hooks', 'a set of printer feet', 'a spare letter F', 'a bag of cable clips', 'a box of dragon eggs'])
  })

  it('give every order a note, whatever it rolled', () => {
    // 1. Set up: rolls from the first to the last there can be
    const rolls = Array.from({ length: 1000 }, (_, note) => note)

    // 2. Do one thing: look up who each one is from
    const notes = rolls.map(note => noteFor({ note }))

    // 3. Check: all 24 come up, none is missing, and the rules know how many there are
    expect(orderNotes).toHaveLength(24)
    expect(village.rules.boxes.senders).toBe(24)
    expect(new Set(notes)).toEqual(new Set(orderNotes))
  })
})

describe('what the game says', () => {
  it('counts hours, hooks and things in your arms', () => {
    // 1. Set up: a few of each
    const minutes = [0.2, 1, 60, 95, 240]

    // 2. Do one thing: say them
    const said = [...minutes.map(told.howLong), joined(told.pickedUp(['the knob'])), joined(told.pickedUp(['the knob', 'the hooks', 'the feet'])), ...['the knob', 'the hooks', 'the feet'].map(told.isOrAre)]

    // 3. Check: each is what a person would say
    expect(said).toEqual([
      '1 minute',
      '1 minute',
      '1 hour',
      '1 hour 35 minutes',
      '4 hours',
      'You pick up the knob. Still warm.',
      'You pick up the knob, the hooks and the feet. Still warm.',
      'is',
      'are',
      'are',
    ])
  })
})
