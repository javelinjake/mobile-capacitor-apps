import type { BenchResult, LayerState, Moment, PlasticId, SkillId } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { find, FIT_STOPS, fitSkill, layerDone, layerDown, layerSkill, nextToSettle, rightStop, settled, steadyHand, taught, usualWay, village } from '@ld/little-fixing-core'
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

  /** Anything to be settled at this moment, one after another. */
  function settleAt(moment: Moment, id: string, printer?: string) {
    for (let skill = nextToSettle(village, save(), id, moment, printer); skill && skill !== 'layer'; skill = nextToSettle(village, save(), id, moment, printer)) {
      const asked = skill
      hearAbout(asked)
      session.act(before => usualWay(village, before, id, asked, printer), true)
      if (nextToSettle(village, save(), id, moment, printer) !== asked)
        continue
      const result = asked === 'fit' ? doTheFit(id) : asked in PLAYS ? PLAYS[asked as keyof typeof PLAYS](start(id, printer), hand, turns) : hand === 'neat' ? 'neat' : 'fine'
      session.act(before => settled(village, before, id, asked, result, printer), true)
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

  return { settleAt, layFirst }
}
