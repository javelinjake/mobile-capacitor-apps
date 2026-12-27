import type { BenchResult, Block, Box, LayerState, Laying, Moment, PlasticId, PlateState, SkillId, Spread } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { find, FIT_STOPS, fitSkill, isSameWay, laidWell, layerDone, layerDown, layerSkill, layingsOf, nextToSettle, plateSettled, plateSkill, rightStop, roomFor, rowsTaken, settled, spreadBox, spreadMoved, steadyHand, taught, theUsualSpread, thingsOn, usualWay, village } from '@ld/little-fixing-core'
import { PLAYS } from './hand-skills'

/** Gets it right, takes it as it comes, or presses whichever button gets it over with. */
export type Hand = 'neat' | 'careless' | 'lazy'

/** One frame of a phone that draws sixty in a second. */
const FRAME = 1000 / 60

/**
 * Does what the bench asks, the way its pages do: hears who teaches it, plays the skill with its own moves, and hands in
 * what it came to.
 */
export function createHand(session: Session, hand: Hand) {
  /** How many things it has done, so that somebody careless is careless in a different way each time. */
  let turns = 0
  const save = () => session.getShown().save
  const start = (id: string, printer?: string) => ({ village, save: save(), part: find(village, id), printer })

  function hearAbout(skill: SkillId) {
    session.act(before => taught(before, skill), true)
    while (session.getShown().line)
      session.pressA()
  }

  function doTheFit(id: string): BenchResult {
    const page = fitSkill.begin(start(id))
    const stop = hand === 'neat' ? rightStop(page.kind) : hand === 'lazy' ? page.stop : turns % FIT_STOPS.length
    return fitSkill.result(fitSkill.move(fitSkill.move(page, { do: 'choose', stop }), { do: 'settle' })) as BenchResult
  }

  /** Somebody careless only looks up now and then, and does whatever was right when they did. */
  function layALine(id: string, printer: string): BenchResult | 'lost' {
    if (hand === 'lazy')
      return 'fine'
    const looksEvery = hand === 'neat' ? 0 : (turns % 5) * 0.03
    let line: LayerState = layerSkill.move(layerSkill.begin(start(id, printer)), { ms: FRAME, isHeld: true })
    let lookedAt = 0
    let isHeld = true
    while (layerSkill.result(line) === null) {
      if (layerDone(line) - lookedAt >= looksEvery) {
        isHeld = steadyHand(line)
        lookedAt = layerDone(line)
      }
      line = layerSkill.move(line, { ms: FRAME, isHeld })
    }
    return layerSkill.result(line)!
  }

  /** Turned until it is this way up, the only way there is of doing it. */
  function turnedTo(spread: Spread, thing: number, now: Block): Spread {
    let after = spread
    for (let tap = 0; tap < 6 && !isSameWay(after.things.find(({ id }) => id === thing)!.now, now); tap++)
      after = spreadMoved(after, { do: 'turn', thing })
    return after
  }

  /** Puts each of them on whichever way up it happens to be, wherever there is room, and starts another plate when there is none. */
  function layAnyOldHow(spread: Spread): Spread {
    let after = spread
    for (const { id } of spread.things) {
      if ((turns + id) % 3 === 0)
        after = spreadMoved(after, { do: 'turn', thing: id })
      const last = after.plates - 1
      const room = () => roomFor(rowsTaken(after.size, thingsOn(after, after.plates - 1)), after.things.find(thing => thing.id === id)!.now)
      if (!room())
        after = spreadMoved(after, { do: 'another' })
      after = spreadMoved(after, { do: 'put', thing: id, plate: after.plates - 1, ...room() ?? { x: 0, y: 0 } })
      if (after.things.find(thing => thing.id === id)!.at === null)
        return spreadMoved(after, { do: 'fill', plate: last })
    }
    return after
  }

  /** Everything still to do of a box, laid out on its page. Somebody neat finds the good way, and does it a move at a time. */
  function layOut(box: Box, kind: 'small' | 'large'): Laying[] {
    turns++
    const spread = spreadBox(village, save(), kind, box)
    const good = hand === 'neat' ? theUsualSpread(village, save(), spread, box) : null
    if (!good)
      return layingsOf(hand === 'careless' ? layAnyOldHow(spread) : spreadMoved(spread, { do: 'fill', plate: 0 }))
    let after = spread
    for (let plate = 0; plate < good.plates; plate++) {
      if (plate > 0)
        after = spreadMoved(after, { do: 'another' })
      for (const { item, now, at } of good.things.filter(thing => thing.at!.plate === plate)) {
        const { id } = after.things.find(thing => thing.item === item && !thing.at)!
        after = spreadMoved(turnedTo(after, id, now), { do: 'put', thing: id, plate, x: at!.x, y: at!.y })
      }
    }
    return layingsOf(after)
  }

  /** All the pieces of one thing, on the one plate. */
  function layThePieces(id: string, printer?: string): PlateState {
    const page = plateSkill.begin(start(id, printer))
    return plateSkill.move(hand === 'neat' ? laidWell(page) : plateSkill.move(page, { do: 'fill' }), { do: 'settle' })
  }

  /** Anything to be settled at this moment, one after another. */
  function settleAt(moment: Moment, id: string, printer?: string) {
    for (let skill = nextToSettle(village, save(), id, moment, printer); skill && skill !== 'layer'; skill = nextToSettle(village, save(), id, moment, printer)) {
      const asked = skill
      hearAbout(asked)
      session.act(before => usualWay(village, before, id, asked, printer), true)
      if (nextToSettle(village, save(), id, moment, printer) !== asked)
        continue
      if (asked === 'plate') {
        const pieces = layThePieces(id, printer)
        session.act(before => plateSettled(village, before, id, pieces, printer), true)
      }
      else {
        const result = asked === 'fit' ? doTheFit(id) : asked in PLAYS ? PLAYS[asked as keyof typeof PLAYS](start(id, printer), hand, turns) : hand === 'neat' ? 'neat' : 'fine'
        session.act(before => settled(village, before, id, asked, result, printer), true)
      }
      turns++
    }
  }

  /** Whether there was a first layer to lay. When there was, the print has started, or it is a nest. */
  function layFirst(printer: string, id: string, plastic: PlasticId): boolean {
    if (nextToSettle(village, save(), id, 'starting', printer) !== 'layer')
      return false
    hearAbout('layer')
    const result = layALine(id, printer)
    session.act(before => layerDown(village, before, printer, id, plastic, result))
    turns++
    return true
  }

  return { settleAt, layFirst, layOut }
}
