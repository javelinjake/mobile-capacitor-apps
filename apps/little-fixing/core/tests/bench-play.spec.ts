import type { PlasticId, Print, Save, Showing, SkillId, Target, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { find, fit, goesBackwards, guide, kindWords, layerDown, lookOf, measured, neatWords, partWords, press, printAgain, propsOff, ringMade, ROOM_OF, rooms, settled, talkTo, taught, teaches, thingOf, told, usualWay, village, villages, wentWrong } from '../src'
import { neatly } from '../src/play/bench'
import { partsOf } from '../src/rules/villages'
import { everywhere, fitted, saveWith } from './save-with'

/** At the works end of the day, with one job in the notebook, measured. */
function job(id: string, more: Partial<Save> = {}): Save {
  return saveWith({ day: 3, open: everywhere, hasTicket: true, fitted: fitted('gate-handle', 'radio-knob', 'tram-lever'), asked: [id], measured: [id], seen: ['first-morning', 'len-ticket', 'len-aboard', 'first-tram', 'first-bed'], ...more })
}
const thing = (id: string): Target => ({ thing: rooms[ROOM_OF[id]!].things.find(one => one.id === thingOf(id))! })
/** Fits what is in your hands, with whoever it is for standing there. */
function goesIn(id: string, print: Partial<Print>, who: Who) {
  const { plastic } = village.parts.find(part => part.id === id)!
  const save = job(id, { carrying: [{ part: id, plastic, ...print }] })
  const { at } = rooms[ROOM_OF[id]!].things.find(one => one.id === thingOf(id))!
  return { before: save, ...press(village, save, thing(id), 0.5, [{ who, at: at[0]! }]) }
}
const words = (says: { words: string }[]) => says.map(line => line.words)

describe('meeting a skill', () => {
  it('is three lines from one person, the first time and never again', () => {
    // 1. Set up: somebody who has never been asked about a fit, or a first layer
    const save = job('hatch-catch')

    // 2. Do one thing: open each page, and open it again
    const [fits, layer] = [taught(save, 'fit'), taught(save, 'layer')]
    const again = taught(fits.save, 'fit')

    // 3. Check: Dov for the fit, Pat for the layer, and nothing the second time
    expect([fits, layer].map(({ says }) => says.map(({ who }) => who))).toEqual([['Dov', 'Dov', 'Dov'], ['Pat', 'Pat', 'Pat']])
    expect(again).toEqual({ save: fits.save, says: [] })
  })

  it('has three lines ready for all six, so switching one on is one line', () => {
    // 1. Set up: every skill there will be
    const skills: SkillId[] = ['layer', 'fit', 'plate', 'way', 'shape', 'gears']

    // 2. Do one thing: read what teaches each
    const lessons = skills.map(skill => teaches[skill])

    // 3. Check: three lines each, all from the same person, and six different people
    expect(lessons.map(says => says.length)).toEqual([3, 3, 3, 3, 3, 3])
    expect(lessons.map(says => new Set(says.map(({ who }) => who)).size)).toEqual([1, 1, 1, 1, 1, 1])
    expect(new Set(lessons.map(([first]) => first!.who)).size).toBe(6)
  })
})

describe('the first layer, at the printer', () => {
  const save = job('letterbox-flap')

  it('starts the print when it holds, with how it went', () => {
    // 1. Set up: the flap, with the plastic chosen
    // 2. Do one thing: lay it down neatly
    const { save: after, says } = layerDown(village, save, 'printer-1', 'letterbox-flap', 'ASA', 'neat')

    // 3. Check: it is printing, it is neat, and you are told when it will be ready, the same as for any other
    expect(after.printers[0]!.job).toMatchObject({ part: 'letterbox-flap', plastic: 'ASA', skills: ['layer'], isNeat: true })
    expect(says).toEqual(told.printStarted('Letterbox flap', 'ASA', 55))
  })

  it('is a nest when it does not, and then you have another go', () => {
    // 1. Set up: the flap, with four prints of ASA
    // 2. Do one thing: lose the first layer, and lay the next one down
    const lost = layerDown(village, save, 'printer-1', 'letterbox-flap', 'ASA', 'lost')
    const next = layerDown(village, lost.save, 'printer-1', 'letterbox-flap', 'ASA', 'fine')

    // 3. Check: one print of plastic gone, nothing on the printer and the job still there. Then it prints
    expect([lost.save.spools.ASA, lost.save.printers[0]!.job, lost.save.asked]).toEqual([3, null, ['letterbox-flap']])
    expect(lost.says).toHaveLength(2)
    expect(next.save.printers[0]!.job!.part).toBe('letterbox-flap')
  })

  it('takes nothing when the print could not have started anyway', () => {
    // 1. Set up: half past ten at night, with the printer still on its hard feet
    const late = { ...save, minute: 22 * 60 + 30 }

    // 2. Do one thing: lose a first layer
    const after = layerDown(village, late, 'printer-1', 'letterbox-flap', 'ASA', 'lost')

    // 3. Check: the very same save
    expect(after).toEqual({ save: late, says: [] })
  })
})

describe('the other pages', () => {
  it('settle one, print a ring for one, and do one the usual way', () => {
    // 1. Set up: the hatch catch, measured, for somebody who is still learning and somebody who is not
    const learning = job('hatch-catch')
    const good = { ...learning, skills: { fit: 8 } }

    // 2. Do one thing: the three buttons
    const [settles, ring, usual] = [settled(village, learning, 'hatch-catch', 'fit', 'too-tight'), ringMade(village, learning, 'hatch-catch'), usualWay(village, good, 'hatch-catch', 'fit')]

    // 3. Check: each has done its one thing, and only the ring has anything to say
    expect(settles.save.settled).toEqual({ 'hatch-catch': { fit: 'too-tight' } })
    expect(ring.save.minute - learning.minute).toBe(15)
    expect(usual.save.settled).toEqual({ 'hatch-catch': { fit: 'neat' } })
    expect([settles, ring, usual].map(({ says }) => says.length)).toEqual([0, 1, 0])
  })
})

describe('picking up something that stood on props', () => {
  it('has you peel them off, the once, and says nothing about props when there were none', () => {
    // 1. Set up: a peg on the shelf with its props on, and one that never had any
    const shelves = [true, undefined].map((hasProps): Print[] => [{ part: 'stall-pegs', plastic: 'ASA', skills: ['way'], ...(hasProps ? { hasProps } : {}) }])
    const saves = shelves.map(shelf => job('stall-pegs', { shelf }))

    // 2. Do one thing: pick each of them up
    const shelf: Target = { thing: rooms.bedroom.things.find(({ id }) => id === 'shelf')! }
    const [propped, plain] = saves.map(save => press(village, save, shelf, 0))

    // 3. Check: the strip comes off after you are told what you are holding, and it is off for good
    expect(propped!.says).toEqual([...plain!.says, ...propsOff])
    expect(propped!.save.carrying).toEqual(plain!.save.carrying)
  })

  it('says nothing about props on the one you had no hand free for', () => {
    // 1. Set up: one hand free, a catch that needed no props, and under it a peg that did
    const shelf: Print[] = [{ part: 'hatch-catch', plastic: 'ASA' }, { part: 'stall-pegs', plastic: 'ASA', skills: ['way'], hasProps: true }]
    const save = job('stall-pegs', { asked: ['hatch-catch', 'stall-pegs'], shelf, canCarry: 1 })
    const target: Target = { thing: rooms.bedroom.things.find(({ id }) => id === 'shelf')! }

    // 2. Do one thing: pick up what you can
    const { save: after, says } = press(village, save, target, 0)

    // 3. Check: the peg is still on the shelf, and so are its props
    expect(after.shelf).toEqual([shelf[1]])
    expect(words(says)).not.toContain(propsOff[0]!.words)
  })
})

describe('fitting it', () => {
  it('says so when it could not be better: more money, a word from whoever it was for, and the hook goes brass', () => {
    // 1. Set up: Mags beside her hatch, and a neat catch
    // 2. Do one thing: fit it
    const { before, save, says } = goesIn('hatch-catch', { skills: ['fit'], isNeat: true }, 'Mags')

    // 3. Check: a quarter more, said out loud, then Mags, then what brass means, the once
    expect(save.cash - before.cash).toBe(28)
    expect(words(says)).toEqual([...words(partWords['hatch-catch']!.fitted), 'Mags pays you £28.', neatWords.Mags[0], told.first.neat[0]!.words])
    expect(save.seen).toContain('first-neat')
  })

  it('says what went wrong as well, in the words you get when you look at it, and still pays', () => {
    // 1. Set up: the same catch, a long way too tight
    // 2. Do one thing: fit it, and look at it
    const { save, says } = goesIn('hatch-catch', { skills: ['fit'], mistake: 'too-tight' }, 'Mags')
    const look = press(village, save, thing('hatch-catch'), 0)

    // 3. Check: the squeak and the mallet, both times
    expect(words(says).slice(-2)).toEqual([expect.stringMatching(/squeaks.*mallet/), 'Mags pays you £22.'])
    expect(words(look.says)).toEqual([lookOf(village, save, 'hatch-catch')])
  })

  it('leaves it to whoever asked to say that it snapped, and to the thing itself when they are not there', () => {
    // 1. Set up: a claw finger printed the way that snaps, with Mr Cole beside the claw, and with only Olwen
    const snapped: Partial<Print> = { skills: ['way'], mistake: 'snapped' }

    // 2. Do one thing: fit it in front of each of them, and look at it afterwards
    const [his, hers] = (['Mr Cole', 'Olwen'] as const).map(who => goesIn('claw-finger', snapped, who))
    const look = press(village, his!.save, thing('claw-finger'), 0)

    // 3. Check: the string comes up once each time, from him or from looking at it, and he pays in full
    expect(his!.says.filter(line => line.words.includes('string'))).toEqual([wentWrong['claw-finger']!.snapped])
    expect(words(hers!.says).filter(line => line.includes('string'))).toEqual([lookOf(village, hers!.save, 'claw-finger')])
    expect(words(look.says)).toEqual([lookOf(village, his!.save, 'claw-finger')])
    expect(his!.save.cash - his!.before.cash).toBe(find(village, 'claw-finger').pays)
  })

  it('has Ida say so when a piece of the lens gear snaps, and nothing about the ones that do not', () => {
    // 1. Set up: four pieces in, and the fifth in your hands, printed the way that snaps and the way that holds
    const four = { 'lens-gear': { day: 2, plastic: 'Nylon' as const, pieces: 4 } }
    const saves = [{ mistake: 'snapped' as const }, {}].map(print => job('lens-gear', { fitted: { ...fitted('gate-handle'), ...four }, carrying: [{ part: 'lens-gear', plastic: 'Nylon', skills: ['way'], ...print }] }))

    // 2. Do one thing: fit both
    const [snapped, held] = saves.map(save => press(village, save, thing('lens-gear'), 0))

    // 3. Check: how many there are to go, and then her, the once
    expect(snapped!.says).toEqual([...told.pieceIn(3), wentWrong['lens-gear']!.snapped])
    expect(held!.says).toEqual(told.pieceIn(3))
  })

  it('is praised in new words every time by everybody at home', () => {
    // 1. Set up: everybody who asks for something at home, and everything they ask for, done neatly in the order of the book
    const jobs = Map.groupBy(village.parts.filter(({ id }) => id !== 'lens-gear' && id !== 'telescope-focus-knob'), ({ who }) => who)

    // 2. Do one thing: hear what they say as each goes in
    const heard = [...jobs].map(([who, parts]) => parts.map(({ id }, index) => {
      const after = saveWith({ fitted: Object.fromEntries(parts.slice(0, index + 1).map(part => [part.id, { day: 2, plastic: part.plastic, pieces: 1, isNeat: true as const }])) })
      return neatly(village, after, id, { part: id, plastic: parts[index]!.plastic, skills: ['fit'], isNeat: true }).find(line => line.who === who)?.words
    }))

    // 3. Check: every one is something they have not said before
    for (const said of heard) {
      expect(said).not.toContain(undefined)
      expect(new Set(said).size).toBe(said.length)
    }
  })

  it('is praised in new words every time down the line, as well', () => {
    // 1. Set up: each village, and all eleven things in it done neatly, in the order they are asked for
    const jobs = villages.flatMap(one => [...Map.groupBy(partsOf(one).map(part => find(village, part)), ({ who }) => who).values()])

    // 2. Do one thing: hear what is said as each goes in
    const heard = jobs.map(parts => parts.map(({ id, who, plastic }, index) => {
      const after = saveWith({ fitted: Object.fromEntries(parts.slice(0, index + 1).map(part => [part.id, { day: 40, plastic: part.plastic, pieces: 1, isNeat: true as const }])) })
      return neatly(village, after, id, { part: id, plastic, skills: ['fit'], isNeat: true }).find(line => line.who === who)?.words
    }))

    // 3. Check: nine people, and none of them ever says the same thing twice
    expect(heard).toHaveLength(9)
    expect(heard.filter(said => said.includes(undefined) || new Set(said).size !== said.length)).toEqual([])
  })

  it('counts what is left of the lens gear only once your backpack is empty', () => {
    // 1. Set up: two pieces in, and two more in your backpack
    const piece = { part: 'lens-gear', plastic: 'Nylon' as const, skills: ['way' as const] }
    const save = job('lens-gear', { canCarry: 4, fitted: { ...fitted('gate-handle'), 'lens-gear': { day: 2, plastic: 'Nylon', pieces: 2 } }, carrying: [piece, piece] })

    // 2. Do one thing: fit both, one after the other
    const one = press(village, save, thing('lens-gear'), 0)
    const both = press(village, one.save, thing('lens-gear'), 0)

    // 3. Check: the other one first, and then how many there are to go
    expect([one.says, both.says]).toEqual([told.pieceInAndOneMore, told.pieceIn(4)])
  })

  it('tells you what goes the wrong way when it goes in, and has something else to say when you look at it', () => {
    // 1. Set up: a wheel for the dome with gears that turn it backwards
    const backwards: Partial<Print> = { skills: ['layer', 'gears'], mistake: 'backwards' }

    // 2. Do one thing: fit it, and look at it afterwards
    const { before, save, says } = goesIn('dome-wheel', backwards, 'Ida')
    const look = press(village, save, thing('dome-wheel'), 0)

    // 3. Check: it says so the once, she pays in full, and what there is to see is not the same words over again
    expect(says.filter(line => line === goesBackwards['dome-wheel'])).toHaveLength(1)
    expect(save.cash - before.cash).toBe(find(village, 'dome-wheel').pays)
    expect(words(look.says)).toEqual([lookOf(village, save, 'dome-wheel')])
    expect(words(says)).not.toContain(lookOf(village, save, 'dome-wheel'))
  })

  it('says nothing about it when it was only fine', () => {
    // 1. Set up: one stop out
    // 2. Do one thing: fit it, and look at it
    const { save, says } = goesIn('hatch-catch', { skills: ['fit'] }, 'Mags')
    const look = press(village, save, thing('hatch-catch'), 0)

    // 3. Check: just what was said before there was a bench
    expect(words(says)).toEqual([...words(partWords['hatch-catch']!.fitted), 'Mags pays you £22.'])
    expect(words(look.says)).toEqual([partWords['hatch-catch']!.mended])
  })

  it('is a note and a toffee from somebody you have not met', () => {
    // 1. Set up: the knob from the note under the door, neat, with nobody there. Only the right plastic and the fit
    const save = job('telescope-focus-knob', { carrying: [{ part: 'telescope-focus-knob', plastic: 'PLA', skills: ['fit'], isNeat: true }] })

    // 2. Do one thing: fit it
    const { says } = press(village, save, thing('telescope-focus-knob'), 0)

    // 3. Check: it never says who
    expect(words(says)).toEqual(expect.arrayContaining([expect.stringContaining('toffee')]))
    expect(says.some(({ who }) => who === 'Ida')).toBe(false)
  })
})

describe('doing one again', () => {
  const squeaking = goesIn('hatch-catch', { skills: ['fit'], mistake: 'too-tight' }, 'Mags').save

  it('puts it in the notebook, and the line at the bottom takes you through it', () => {
    // 1. Set up: a squeaking catch, and everybody else quiet for now
    const quiet = { ...squeaking, lastFitted: Object.fromEntries(village.parts.map(({ who }) => [who, 3])) }

    // 2. Do one thing: ask to print it again
    const { save, says } = printAgain(village, quiet, 'hatch-catch')

    // 3. Check: it says so, and there is a fit to decide first
    expect(words(says)).toEqual(['It goes in your notebook.'])
    expect(guide(village, save, 'hatch-catch').words).toBe('Decide how much room the catch needs')
  })

  it('does not have them ask you for it from the beginning, or say it is broken', () => {
    // 1. Set up: Mags, who has nothing else to ask for yet, and a catch you are doing again
    const { save } = printAgain(village, squeaking, 'hatch-catch')

    // 2. Do one thing: talk to her
    const { says } = talkTo(village, save, 'Mags')

    // 3. Check: she knows it works, and says you need not
    expect(words(says)).toEqual([expect.stringMatching(/again|Another go/)])
    expect(words(says)).not.toEqual([partWords['hatch-catch']!.cracked])
  })
})

describe('a thing that did not come out right', () => {
  it('is mentioned now and then by whoever has it, kindly, and never while they are waiting for something', () => {
    // 1. Set up: Len with a drooping knob, all through a morning, and the same with a job of his in the notebook
    const drooping = saveWith({ day: 3, fitted: { ...fitted('gate-handle'), 'radio-knob': { day: 1, plastic: 'PLA', pieces: 1 } }, lastFitted: { Len: 2 }, cracks: [{ part: 'radio-knob', day: 5, since: 1 }], seen: ['first-morning'] })
    const minutes = Array.from({ length: 60 }, (_, index) => 7 * 60 + index * 7)
    const hears = (save: Save) => minutes.flatMap(minute => words(talkTo(village, { ...save, minute }, 'Len').says))

    // 2. Do one thing: talk to him sixty times
    const [idle, waiting] = [hears(drooping), hears({ ...drooping, asked: ['tram-lever'] })]

    // 3. Check: a third of the time, and otherwise what he always says
    const isKind = (line: string) => kindWords.droops.includes(line)
    expect(idle.filter(isKind).length).toBe(20)
    expect(waiting.filter(isKind)).toEqual([])
  })
})

describe('the line at the bottom', () => {
  it('knows a job is waiting to be settled, and goes on to printing once it is', () => {
    // 1. Set up: a catch that has just been measured, and the fit still to say
    const save = measured(job('hatch-catch', { measured: [] }), 'hatch-catch').save

    // 2. Do one thing: read the line, settle the fit, and read it again
    const before = guide(village, save, 'hatch-catch')
    const after = guide(village, settled(village, save, 'hatch-catch', 'fit', 'fine').save, 'hatch-catch')

    // 3. Check: two things to do, and both at the printer
    expect([before.words, after.words]).toEqual(['Decide how much room the catch needs', 'Print the catch'])
    expect(before.to).toEqual({ room: 'bedroom', thing: 'printer-0' })
    expect(after.to).toEqual(before.to)
  })

  it('says only to print it when the first layer is all there is', () => {
    // 1. Set up: the letterbox flap, which asks nothing until the print starts
    const save = job('letterbox-flap')

    // 2. Do one thing: read the line
    const next = guide(village, save, 'letterbox-flap')

    // 3. Check: the same as ever
    expect(next.words).toBe('Print the flap')
  })

  it('sends you for plastic before it says a word about the fit', () => {
    // 1. Set up: the catch, and no plastic of any kind
    const save = job('hatch-catch', { spools: { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 } })

    // 2. Do one thing: read the line
    const next = guide(village, save, 'hatch-catch')

    // 3. Check: Pat first
    expect(next.words).toContain('out of plastic')
  })
})

describe('every way it can go', () => {
  it('leaves a repair mended, whatever plastic and whatever mistake', () => {
    // 1. Set up: a big wheel gear in all five plastics, with each mistake there is and with none
    const plastics: PlasticId[] = ['PLA', 'PETG', 'TPU', 'ASA', 'Nylon']
    const mistakes: (Exclude<Showing, 'droops'> | undefined)[] = [undefined, 'too-tight', 'too-loose', 'snapped', 'sticks-out', 'backwards']
    const prints = plastics.flatMap(plastic => mistakes.map((mistake): Print => ({ part: 'big-wheel-gear', plastic, skills: ['fit', 'layer'], ...(mistake ? { mistake } : {}) })))

    // 2. Do one thing: fit every one of them
    const after = prints.map(print => fit(village, job('big-wheel-gear', { open: ['home', 'street', 'harbour'], carrying: [print] }), 'big-wheel-gear', 0.5))

    // 3. Check: thirty gears in, thirty piers open, and £90 each
    expect(after.filter(save => save.open.includes('pier') && save.cash === 22 + 90 && save.asked.length === 0)).toHaveLength(30)
  })
})
