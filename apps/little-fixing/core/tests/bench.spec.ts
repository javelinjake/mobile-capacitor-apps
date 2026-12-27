import type { Print, Save } from '../src'
import { describe, expect, it } from 'vitest'
import { asksFor, buyGear, everyPart, find, fit, fitSkill, gearsSkill, inOrder, isInTheGame, knackOf, measure, nextToSettle, rightLay, runPrinters, settle, shapeSkill, SKILLS, startPrint, theUsualWay, toSettle, village, waySkill } from '../src'
import { isFromAway } from '../src/rules/away'
import { everywhere, fitted, plenty, saveWith } from './save-with'

/** One or more jobs, measured, on the second day, with plenty of plastic and a large printer. */
function jobs(...asked: string[]): Save {
  return saveWith({ day: 2, open: everywhere, hasTicket: true, place: 'garage', spools: plenty, asked, measured: asked, printers: [{ id: 'small', kind: 'small', job: null }, { id: 'large', kind: 'large', job: null }] })
}
const ASKS_NOTHING = [
  ...['gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket', 'radio-knob', 'digger-wheel', 'washing-machine-foot', 'music-box-key', 'cup-hooks'],
  ...['steam-tap-knob', 'parcel-scale-feet', 'vent-clips', 'net-floats', 'fog-bell-pad', 'lantern-clips', 'coin-scoop', 'hive-roof-catch', 'lighthouse-door-handle'],
]
const printIn = (save: Save, printer: string): Print => save.printers.find(({ id }) => id === printer)!.job!

describe('what a job asks for', () => {
  it('is nothing at all for the eighteen quick ones, your own house among them', () => {
    // 1. Set up: every one of the sixty in the notebook
    const save = jobs(...village.parts.map(({ id }) => id))

    // 2. Do one thing: find the ones that name no skill
    const quick = village.parts.filter(({ skills, eachPiece }) => !skills && !eachPiece).map(({ id }) => id)

    // 3. Check: just those, and none of them asks for anything
    expect(quick.sort()).toEqual([...ASKS_NOTHING].sort())
    expect(quick.flatMap(id => asksFor(village, save, id))).toEqual([])
  })

  it('leaves out a skill that is not in the game yet', () => {
    // 1. Set up: every skill any of the sixty names, and which of them the game has
    const named = [...new Set(village.parts.flatMap(({ skills = [] }) => skills))]
    const save = jobs(...village.parts.map(({ id }) => id))

    // 2. Do one thing: ask every job what it wants
    const asked = [...new Set(village.parts.flatMap(({ id }) => asksFor(village, save, id)))]

    // 3. Check: all six are written down, and only the ones in the game are ever asked for
    expect(named.sort()).toEqual(['fit', 'gears', 'layer', 'plate', 'shape', 'way'])
    expect(asked.sort()).toEqual(named.filter(isInTheGame))
    expect(Object.entries(SKILLS).every(([id, skill]) => skill.id === id)).toBe(true)
  })

  it('is whatever it names, for everything there is to make: your house, side quests, the villages and The Other Light as well', () => {
    // 1. Set up: every part in the game in the notebook, measured, less the lens gear, which has its own list
    const parts = everyPart(village).filter(({ eachPiece }) => !eachPiece)
    const save = jobs(...parts.map(({ id }) => id))

    // 2. Do one thing: ask each what it wants, and what comes up on the printer’s page before it can start
    const asked = parts.map(({ id }) => asksFor(village, save, id).sort())
    const before = Object.fromEntries(parts.filter(({ id, set }) => set && !isFromAway(id)).flatMap(({ id }) => ['way', 'shape', 'gears'].flatMap(skill => nextToSettle(village, save, id, 'before') === skill ? [[id, skill]] : [])))

    // 3. Check: just what is written down for it, and the ones from the later sets each stop you at the bench. Those from away are in away.spec.ts
    expect(asked).toEqual(parts.map(({ skills = [] }) => skills.filter(isInTheGame).sort()))
    expect(before).toEqual({
      'window-box-brackets': 'way',
      'cat-flap-hinge': 'way',
      'clothes-airer': 'gears',
      'landing-lamp': 'shape',
      'platform-letters': 'shape',
      'owl-box-front': 'way',
      'organ-card': 'shape',
      'drum-gears': 'gears',
      'sledge-runner': 'way',
      'shop-sign-hook': 'way',
      // Nether Creak.
      'sluice-handle': 'gears',
      'ferry-bell-bracket': 'way',
      'butter-churn': 'gears',
      'shutter-dog': 'shape',
      'ferry-winder': 'gears',
      'loom': 'shape',
      'shutter-handle': 'gears',
      'code-wheel': 'shape',
      'fog-horn-reed': 'way',
      'mooring-ring': 'way',
      // Great Wobbling.
      'coat-hooks': 'way',
      'ski-lift-gate': 'gears',
      'handrail-joints': 'way',
      'telescope-clamp': 'way',
      'cable-car-strap': 'way',
      'picnic-box-latch': 'shape',
      'stilt-braces': 'way',
    })
  })

  it('is a different thing for each piece of the lens gear, and nothing for the last', () => {
    // 1. Set up: from none to seven of its pieces in
    const saves = Array.from({ length: 8 }, (_, pieces): Save => ({ ...jobs('lens-gear'), fitted: pieces === 0 ? {} : { 'lens-gear': { day: 1, plastic: 'Nylon', pieces } } }))

    // 2. Do one thing: read what each piece is down for, and ask what comes up
    const pieces = find(village, 'lens-gear').eachPiece!
    const asked = saves.map(save => asksFor(village, save, 'lens-gear'))

    // 3. Check: the plastic, six skills one after another, and then nothing
    expect(pieces).toEqual([[], ['layer'], ['fit'], ['plate'], ['way'], ['shape'], ['gears'], []])
    expect(asked).toEqual(pieces.map(piece => piece.filter(isInTheGame)))
  })

  it('has an answer ready for each piece of the lens gear that goes by one', () => {
    // 1. Set up: the bench, with the lens gear on it
    const gear = find(village, 'lens-gear')
    const start = { village, save: jobs('lens-gear'), part: gear }

    // 2. Do one thing: sit down to the third piece, the fifth, the sixth and the seventh
    const [third, fifth, sixth, seventh] = [fitSkill.begin(start), waySkill.begin(start), shapeSkill.begin(start), gearsSkill.begin(start)]

    // 3. Check: it turns, it stands up, it is the corner that never turned up, and the last thing it turns is the lens
    expect(third.kind).toBe('turns')
    expect(rightLay(fifth.way)).toBe('standing')
    expect(sixth.drawing.name).toBe('the corner')
    expect(seventh.board.thing).toBe('the lens')
  })

  it('is the last thing any piece of the lens gear asked for, when you make a piece of it again', () => {
    // 1. Set up: all eight in, and one more to make because you would like to do it better
    const save: Save = { ...jobs('lens-gear'), found: ['lens-gear'], fitted: { 'lens-gear': { day: 1, plastic: 'Nylon', pieces: 8 } } }
    const inTheGame = find(village, 'lens-gear').eachPiece!.map(piece => piece.filter(isInTheGame))

    // 2. Do one thing: ask what it wants
    const asked = asksFor(village, save, 'lens-gear')

    // 3. Check: the last of them, and not the last piece, which asked for nothing and could never be neat
    expect(asked).toEqual(inTheGame.findLast(piece => piece.length > 0))
  })

  it('is nothing for a job that is not in the notebook', () => {
    // 1. Set up: nobody has asked for the hatch catch
    const save = jobs()

    // 2. Do one thing: ask what it wants, and try to settle it
    const [skills, after] = [asksFor(village, save, 'hatch-catch'), settle(village, save, 'hatch-catch', 'fit', 'neat')]

    // 3. Check: nothing, and the very same save
    expect(skills).toEqual([])
    expect(after).toBe(save)
  })

  it('goes by the pieces that are printing as well as the ones that are in', () => {
    // 1. Set up: the first piece on the large printer
    const save = startPrint(village, jobs('lens-gear'), 'large', 'lens-gear', 'Nylon')

    // 2. Do one thing: ask about the next
    const next = asksFor(village, save, 'lens-gear')

    // 3. Check: the second piece, which is a first layer
    expect(next).toEqual(['layer'])
  })
})

describe('when it comes up', () => {
  it('is the fit as you finish measuring, and the first layer as the print starts', () => {
    // 1. Set up: the big wheel gear, which has both
    const save = jobs('big-wheel-gear')

    // 2. Do one thing: go through the three moments, settling what there is each time
    const measuring = nextToSettle(village, save, 'big-wheel-gear', 'measuring')
    const after = settle(village, save, 'big-wheel-gear', 'fit', 'neat')
    const atThePrinter = nextToSettle(village, after, 'big-wheel-gear', 'before', 'large')
    const starting = nextToSettle(village, after, 'big-wheel-gear', 'starting', 'large')

    // 3. Check: the fit, then nothing on the printer’s page, then the layer
    expect([measuring, atThePrinter, starting]).toEqual(['fit', null, 'layer'])
  })

  it('is on the printer’s page for a drawing, for gears and for which way up, and all of it is before the first layer', () => {
    // 1. Set up: a repair for each of the three, measured
    const save = jobs('claw-finger', 'guards-whistle', 'belt-roller')

    // 2. Do one thing: ask what comes up as you finish measuring, and then on the printer’s page
    const asked = ['claw-finger', 'guards-whistle', 'belt-roller'].map(id => (['measuring', 'before'] as const).map(moment => nextToSettle(village, save, id, moment, 'large')))

    // 3. Check: never while you measure, and on the page, while there is still time to change your mind
    expect(asked).toEqual([[null, 'way'], [null, 'shape'], [null, 'gears']])
    expect(inOrder(['layer', 'way', 'gears', 'shape', 'fit'])).toEqual(['fit', 'shape', 'gears', 'way', 'layer'])
  })

  it('waits for you at the printer when you left it, and is never asked twice for one print', () => {
    // 1. Set up: the hatch catch, measured, and the page about its fit shut without an answer
    const left = measure({ ...jobs(), asked: ['hatch-catch'] }, 'hatch-catch')

    // 2. Do one thing: go to the printer, settle it there, and ask again
    const waiting = nextToSettle(village, left, 'hatch-catch', 'before')
    const after = settle(village, left, 'hatch-catch', 'fit', 'fine')

    // 3. Check: it was there, it is not any more, and it cannot be changed by asking again
    expect(waiting).toBe('fit')
    expect(toSettle(village, after, 'hatch-catch')).toEqual([])
    expect(settle(village, after, 'hatch-catch', 'fit', 'neat')).toBe(after)
  })

  it('is asked afresh for the next print of the same thing', () => {
    // 1. Set up: a catch settled and printing
    const save = settle(village, jobs('hatch-catch'), 'hatch-catch', 'fit', 'too-tight')
    const printing = startPrint(village, save, 'small', 'hatch-catch', 'ASA')

    // 2. Do one thing: think better of it, and ask what another would want
    const next = toSettle(village, printing, 'hatch-catch')

    // 3. Check: the first one took its answer with it, and this one has none yet
    expect(printIn(printing, 'small').mistake).toBe('too-tight')
    expect(printing.settled).toEqual({})
    expect(next).toEqual(['fit'])
  })

  it('never stops a print: what you did not settle is fine, and not neat', () => {
    // 1. Set up: the big wheel gear with its fit right and nothing said about the layer, and the same with both right
    const half = settle(village, jobs('big-wheel-gear'), 'big-wheel-gear', 'fit', 'neat')
    const both = settle(village, half, 'big-wheel-gear', 'layer', 'neat')

    // 2. Do one thing: start each
    const prints = [half, both].map(save => printIn(startPrint(village, save, 'large', 'big-wheel-gear', 'Nylon'), 'large'))

    // 3. Check: both start, and only the second is neat
    expect(prints.map(({ isNeat }) => isNeat)).toEqual([undefined, true])
    expect(prints.map(({ mistake }) => mistake)).toEqual([undefined, undefined])
  })

  it('goes with the print all the way to where it is fitted', () => {
    // 1. Set up: a loose switch on the printer
    const save = settle(village, jobs('crane-switch'), 'crane-switch', 'fit', 'too-loose')
    const printing = startPrint(village, save, 'small', 'crane-switch', 'PLA')

    // 2. Do one thing: let it finish
    const [made] = runPrinters(village, printing, 999).shelf

    // 3. Check: still loose
    expect([made!.part, made!.mistake, made!.skills]).toEqual(['crane-switch', 'too-loose', ['fit']])
  })
})

describe('a printer you have just bought', () => {
  /** With a second small printer, out of the box this minute. */
  const withNew = (...asked: string[]) => buyGear(village, { ...jobs(...asked), printers: [{ id: 'printer-1', kind: 'small', job: null }], cash: 999, fitted: fitted('radio-knob') }, 'small-printer')

  it('has a first layer to see to, once, and only for a job that asks for something', () => {
    // 1. Set up: a catch, which only asks about its fit, and the garden gate, which asks for nothing
    const save = withNew('hatch-catch', 'gate-handle')

    // 2. Do one thing: ask on the old one and on the new one, and again once the new one has been used
    const [old, brandNew, gate] = [asksFor(village, save, 'hatch-catch', 'printer-1'), asksFor(village, save, 'hatch-catch', 'printer-2'), asksFor(village, save, 'gate-handle', 'printer-2')]
    const used = startPrint(village, save, 'printer-2', 'hatch-catch', 'ASA')

    // 3. Check: only the catch, only on the new one, and only the first time
    expect([old, brandNew, gate]).toEqual([['fit'], ['fit', 'layer'], []])
    expect(asksFor(village, used, 'hatch-catch', 'printer-2')).toEqual(['fit'])
  })

  it('stays new while it prints something quick, and never makes a job ask for three things', () => {
    // 1. Set up: the gate on the new printer, and the ghost’s jaw, which has two skills of its own
    const save = withNew('gate-handle', 'ghost-train-jaw')

    // 2. Do one thing: print the gate, and ask about the jaw
    const after = startPrint(village, save, 'printer-2', 'gate-handle', 'ASA')
    const jaw = asksFor(village, save, 'ghost-train-jaw', 'printer-2')

    // 3. Check: there is still a first layer to come, and not for the jaw
    expect(after.printers[1]!.isNew).toBe(true)
    expect(printIn(after, 'printer-2').skills).toBeUndefined()
    expect(jaw).not.toContain('layer')
  })
})

describe('the first day', () => {
  it('has no first layer in it, for a job that is down for one or on a printer you have just bought, and the next day has both', () => {
    // 1. Set up: a flap that is down for a first layer and a catch that is not, with a second printer bought that evening
    const later = buyGear(village, { ...jobs('letterbox-flap', 'hatch-catch'), printers: [{ id: 'printer-1', kind: 'small', job: null }], cash: 999, fitted: fitted('radio-knob') }, 'small-printer')
    const saves = [{ ...later, day: 1 }, later]

    // 2. Do one thing: ask what the flap wants on the old printer, and what the catch wants on the new one, on both days
    const asked = saves.map(save => [asksFor(village, save, 'letterbox-flap', 'printer-1'), asksFor(village, save, 'hatch-catch', 'printer-2')])

    // 3. Check: the fit and nothing else, and then a first layer for each
    expect(asked).toEqual([[[], ['fit']], [['layer'], ['fit', 'layer']]])
  })

  it('leaves the printer new, so that its first layer is still to come in the morning', () => {
    // 1. Set up: the flap printed on a new printer on the first evening
    const evening: Save = { ...jobs('letterbox-flap', 'hatch-catch'), day: 1, printers: [{ id: 'printer-2', kind: 'small', isNew: true, job: null }] }
    const printed = runPrinters(village, startPrint(village, evening, 'printer-2', 'letterbox-flap', 'ASA'), 999)

    // 2. Do one thing: ask about the catch the day after
    const morning = asksFor(village, { ...printed, day: 2 }, 'hatch-catch', 'printer-2')

    // 3. Check: the flap came out sound and asked for nothing, and the catch has a first layer to see to
    expect([printed.shelf[0]!.part, printed.shelf[0]!.skills, printed.shelf[0]!.mistake]).toEqual(['letterbox-flap', undefined, undefined])
    expect(morning).toEqual(['fit', 'layer'])
  })
})

describe('getting good at it', () => {
  it('goes up by one for each skill in a neat job, and not at all for any other', () => {
    // 1. Set up: a gear with both its skills right, one with only one right, and one right in every way but the plastic
    const gear = (layer: 'neat' | 'fine', plastic: Print['plastic']) => {
      const save = settle(village, settle(village, jobs('big-wheel-gear'), 'big-wheel-gear', 'fit', 'neat'), 'big-wheel-gear', 'layer', layer)
      const made = runPrinters(village, startPrint(village, save, 'large', 'big-wheel-gear', plastic), 999)
      return { ...made, shelf: [], carrying: made.shelf }
    }

    // 2. Do one thing: fit each
    const after = [gear('neat', 'Nylon'), gear('fine', 'Nylon'), gear('neat', 'PLA')].map(save => fit(village, save, 'big-wheel-gear', 0))

    // 3. Check: one more in each, and then nothing but having met them
    expect(after.map(({ skills }) => skills)).toEqual([{ fit: 1, layer: 1 }, { fit: 0, layer: 0 }, { fit: 0, layer: 0 }])
  })

  it('only ever goes up: settling another one never starts the count again', () => {
    // 1. Set up: somebody with five neat fits behind them
    const save = { ...jobs('hatch-catch'), skills: { fit: 5 } }

    // 2. Do one thing: get the next one wrong
    const after = settle(village, save, 'hatch-catch', 'fit', 'too-tight')

    // 3. Check: still five
    expect(after.skills).toEqual({ fit: 5 })
  })

  it('shows you where to look after four, and gives you a button after eight', () => {
    // 1. Set up: from never having met it to well past knowing it
    const counts = [undefined, 0, 3, 4, 7, 8, 20]

    // 2. Do one thing: ask how well each knows it
    const knacks = counts.map(fits => knackOf({ skills: fits === undefined ? {} : { fit: fits } }, 'fit'))

    // 3. Check: four is a hint, and eight is the usual way
    expect(knacks).toEqual(['new', 'learning', 'learning', 'hint', 'hint', 'usual', 'usual'])
  })

  it('makes the button neat every time, and leaves it out until then', () => {
    // 1. Set up: the big wheel gear, for somebody with seven behind them and somebody with eight
    const [seven, eight] = [7, 8].map(count => ({ ...jobs('big-wheel-gear'), skills: { fit: count, layer: count } })) as [Save, Save]

    // 2. Do one thing: press it for both of its skills
    const pressed = theUsualWay(village, theUsualWay(village, eight, 'big-wheel-gear', 'fit'), 'big-wheel-gear', 'layer')

    // 3. Check: both neat, and nothing for the other
    expect(pressed.settled).toEqual({ 'big-wheel-gear': { fit: 'neat', layer: 'neat' } })
    expect(theUsualWay(village, seven, 'big-wheel-gear', 'fit')).toBe(seven)
  })
})
