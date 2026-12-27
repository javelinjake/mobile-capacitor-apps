import type { BenchResult, Cog, GearsState, Print, Save, SkillId, Square } from '../src'
import { expect } from 'vitest'
import { asksFor, awayWords, find, fitSkill, gearsSkill, isFromAway, laidWell, layerSkill, LAYS, letterFor, letterRead, lying, measured, plateSkill, press, rooms, settle, shapeSkill, shownOf, sleep, steadyHand, turnIt, unread, village, waySkill, workOut } from '../src'
import { FIT } from '../src/bench/numbers'
import { suits } from '../src/check'
import { suitsFit } from '../src/check/fits'

/** Somebody who mends what comes in a letter, with the letter in one hand and the callipers in the other, and never a look at the answers. */

const thing = (room: 'kitchen' | 'post-office', id: string) => rooms[room].things.find(one => one.id === id)!
export const pressMat = (save: Save) => press(village, save, { thing: thing('kitchen', 'mat') }, 0)
export const pressCounter = (save: Save, isPatIn = true) => press(village, save, { thing: thing('post-office', 'counter') }, 0, isPatIn ? [{ who: 'Pat', at: { x: 0, y: 0 } }] : [])
/** What is in the notebook from away. Somebody in the village may want another of something as well. */
export const inEnvelopes = ({ asked }: Save): string[] => asked.filter(isFromAway)
export const nextMorning = (save: Save): Save => sleep(village, { ...save, minute: 22 * 60 })

/** Everything on the mat read, and whatever came in an envelope measured. */
export function seeToTheMat(save: Save): Save {
  let after = save
  while (unread(after).length > 0)
    after = letterRead(after, unread(after)[0]!.id).save
  for (let page = pressMat(after); typeof page.then === 'object' && page.then.kind === 'measure'; page = pressMat(after))
    after = measured(after, page.then.part).save
  return after
}

/** On every free peg, every size there is, until something goes round the right way. */
function untilItTurns(state: GearsState): GearsState {
  const [seen, tries] = [new Set<string>(), [state]]
  const named = (on: readonly Cog[]) => on.map(({ across, down, size }) => `${across},${down},${size}`).sort().join(' ')
  for (const one of tries) {
    const turned = gearsSkill.move(one, { do: 'turn' })
    if (turned.turned?.goes === 'right')
      return turned
    const fresh = one.board.pegs.flatMap(peg => [...new Set(one.board.tray)].map(size => gearsSkill.move(one, { do: 'put', peg, size }))).filter(next => next !== one && !seen.has(named(next.on)))
    fresh.forEach(next => seen.add(named(next.on)))
    // Only those where the turning has got as far as the last one put on.
    tries.push(...fresh.filter(next => turnIt(next.board, next.on).going.some(({ gear }) => gear === next.on.at(-1))))
  }
  return state
}

/** One skill, with only what the page shows and what the letter says. */
function atTheBench(save: Save, id: string, skill: SkillId, fitClue: string): BenchResult | 'lost' | null {
  const start = { village, save, part: find(village, id), printer: 'printer-1' }
  switch (skill) {
    case 'fit': {
      const [kind] = suitsFit(fitClue)
      const stop = FIT.stops.indexOf(FIT.right[kind!])
      return fitSkill.result(fitSkill.move(fitSkill.move(fitSkill.begin(start), { do: 'choose', stop }), { do: 'settle' }))
    }
    case 'way': {
      // Bend one each way up, and print the one that holds and hangs over nothing.
      const begun = waySkill.begin(start)
      const lay = LAYS.find(one => lying(begun.way, one).holds && !lying(begun.way, one).needsProps)!
      return waySkill.result(waySkill.move(waySkill.move(begun, { do: 'lay', lay }), { do: 'settle' }))
    }
    case 'shape': {
      const begun = shapeSkill.begin(start)
      const squares = workOut(shownOf(begun.drawing)).flatMap((row, down) => [...row].flatMap((square, across): Square[] => square === '#' ? [{ across, down }] : []))
      return shapeSkill.result(shapeSkill.move(squares.reduce((state, at) => shapeSkill.move(state, { do: 'draw', from: at, to: at, isThere: true }), begun), { do: 'settle' }))
    }
    case 'gears': return gearsSkill.result(gearsSkill.move(untilItTurns(gearsSkill.begin(start)), { do: 'settle' }))
    case 'plate': return plateSkill.result(plateSkill.move(laidWell(plateSkill.begin(start)), { do: 'settle' }))
    case 'layer': {
      let state = layerSkill.begin(start)
      for (let frame = 0; layerSkill.result(state) === null && frame < 2000; frame++)
        state = layerSkill.move(state, { ms: 16, isHeld: frame === 0 || steadyHand(state) })
      return layerSkill.result(state)
    }
    default: throw new Error(`Nobody here can do ${skill}`)
  }
}

/** Printed, and in your hands: everything it asks for at the bench done by hand, in the plastic that the letter points at. */
export function makeIt(save: Save, id: string, changes: Partial<Print> = {}): Save {
  const { says } = awayWords(String(letterFor(save, id)!.number))
  const [clue, fitClue] = [says[2]!, says[3]!]
  const plastics = suits(clue)
  expect(plastics, clue).toHaveLength(1)
  const skills = asksFor(village, save, id)
  const results = skills.map(skill => atTheBench(save, id, skill, fitClue))
  expect(results, id).toEqual(skills.map(() => 'neat'))
  const after = skills.reduce((before, skill) => settle(village, before, id, skill, 'neat'), save)
  return { ...after, carrying: [...after.carrying, { part: id, plastic: plastics[0]!, skills, isNeat: true, ...changes }] }
}

/** Every morning, as far as this day: the mat, then the bench, then Pat’s. */
export function playAway(start: Save, until: number, changes: (id: string, save: Save) => Partial<Print> = () => ({})): Save {
  let save = start
  while (save.day < until) {
    save = seeToTheMat(save)
    for (const id of inEnvelopes(save))
      save = makeIt(save, id, changes(id, save))
    save = nextMorning(pressCounter(save).save)
  }
  return save
}
