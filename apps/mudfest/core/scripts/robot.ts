import type { DayResult, FieldEvent, FieldIndex, KitType, Picks, Weekend } from '../src/index'
import { answerTrouble, at, billCost, bookBands, canPut, DAYS, enoughFor, flowTo, freeCrews, GH, GW, nextDay, oldestJob, openGates, priceOf, pullOut, putKit, sendCrew, sendTractor, squareMud, startWeekend, step, throwStraw, TROUBLES } from '../src/index'

/** What a robot organiser bothers with. */
export interface Habits {
  /** How many people's worth of kit it buys, as a share of the crowd. */
  kit: number
  bigBands: boolean
  boards: boolean
  slides: number
  crews: boolean
  tractor: boolean
  pulls: boolean
  straw: boolean
  /** Which way out it takes: the first, the second, or the cheaper-looking one. */
  answers: 0 | 1 | 'free' | 'paid'
}

export const BEST: Habits = { kit: 1, bigBands: true, boards: true, slides: 1, crews: true, tractor: true, pulls: true, straw: true, answers: 'free' }
export const NOTHING: Habits = { kit: 0, bigBands: false, boards: false, slides: 0, crews: false, tractor: false, pulls: false, straw: false, answers: 'free' }
/** Somebody playing for the first time, with half an eye on it. */
export const CARELESS: Habits = { kit: 0.55, bigBands: false, boards: false, slides: 1, crews: true, tractor: false, pulls: false, straw: false, answers: 0 }

const SPOTS: Record<'bar' | 'loos' | 'chips', [number, number][]> = {
  bar: [[3, 10], [6, 11], [0, 7], [8, 13], [3, 14], [0, 13], [12, 14]],
  loos: [[10, 10], [13, 7], [13, 11], [0, 10], [11, 14], [5, 15], [9, 16]],
  chips: [[0, 4], [13, 4], [6, 14], [0, 16], [13, 16]],
}
const SLIDES: [number, number][] = [[1, 14], [10, 14], [6, 13], [12, 13], [2, 13], [8, 13], [0, 14], [11, 15], [4, 14]]

function buyFirst(w: Weekend, type: KitType, spots: [number, number][]): boolean {
  for (const [x, y] of spots) {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [1, 1], [-1, 1]] as const) {
      if (canPut(w, type, x + dx, y + dy))
        return putKit(w, type, x + dx, y + dy)
    }
  }
  return false
}

/** Where feet will go: every way from a stall or the gate to the stage, counted. */
function busiestSquares(w: Weekend): number[] {
  const feet = new Float32Array(GW * GH)
  const toStage = flowTo(w, 7, 6)
  const walkFrom = (sx: number, sy: number, many: number) => {
    let x = sx
    let y = sy
    for (let i = 0; i < 40 && toStage[at(x, y)]! > 0.5; i++) {
      feet[at(x, y)] = feet[at(x, y)]! + many
      let best: [number, number] = [x, y]
      for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]] as const) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < GW && ny < GH && toStage[at(nx, ny)]! < toStage[at(...best)]!)
          best = [nx, ny]
      }
      if (best[0] === x && best[1] === y)
        break
      x = best[0]
      y = best[1]
    }
  }
  walkFrom(7, 19, 3)
  for (const { gx, gy, type } of w.stalls) {
    if (type !== 'slide') {
      walkFrom(gx, gy + 1, 4)
      walkFrom(gx + 1, gy + 1, 4)
      walkFrom(gx, gy + 2, 1)
    }
  }
  for (let y = 3; y < 8; y++) {
    for (let x = 3; x < 12; x++)
      feet[at(x, y)] = feet[at(x, y)]! + 2.5
  }
  return [...feet].map((many, i) => [many, i] as const).filter(([many]) => many > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i)
}

export function robotBuilds(w: Weekend, habits: Habits) {
  const crowd = DAYS[w.day].people * 10 * habits.kit
  const slides = () => w.stalls.filter(({ type }) => type === 'slide').length
  if (slides() < habits.slides)
    buyFirst(w, 'slide', SLIDES)
  for (let i = 0; i < 12; i++) {
    const short = (['loos', 'bar', 'chips'] as const).filter(type => enoughFor(w, type) < crowd).sort((a, b) => enoughFor(w, a) - enoughFor(w, b))
    if (!short.some(type => buyFirst(w, type, SPOTS[type])))
      break
  }
  if (!habits.boards)
    return
  const keep = 250
  for (const square of busiestSquares(w)) {
    if (w.money - priceOf(w, 'boards') < keep)
      break
    if (canPut(w, 'boards', square % GW, Math.floor(square / GW)))
      putKit(w, 'boards', square % GW, Math.floor(square / GW))
  }
}

/** The muddiest straight run to a hedge, or to a slide that could do with it. */
function bestLine(w: Weekend): [number, number][] | null {
  const hungry = w.stalls.find(({ type, fill }) => type === 'slide' && fill < 0.35)
  let best: [number, number][] | null = null
  let most = 1.6
  for (let gy = 3; gy < GH - 1; gy++) {
    for (const [from, to] of [[7.5, 0.4], [7.5, 14.6], [3.5, 14.6], [11.5, 0.4]] as const) {
      let mud = 0
      for (let gx = Math.floor(Math.min(from, to)); gx < Math.max(from, to); gx++) {
        if (w.solid[at(gx, gy)])
          mud -= 1
        else if (!w.boards[at(gx, gy)])
          mud += squareMud(w, gx, gy)
        else
          mud += w.muck[at(gx, gy)]! * 0.7
      }
      if (mud > most) {
        most = mud
        best = hungry ? [[from, gy + 0.5], [hungry.gx + 1, hungry.gy + 3.4]] : [[from, gy + 0.5], [to, gy + 0.5]]
      }
    }
  }
  return best
}

export function robotDay(w: Weekend, habits: Habits, seen?: (w: Weekend, events: FieldEvent[]) => void) {
  const wants: Picks = habits.bigBands ? [1, 1, 1] : [0, 0, 0]
  const picks = ([wants, [0, 1, 1], [0, 0, 1], [0, 0, 0]] as Picks[]).find(one => billCost(w, one) <= w.money - (habits.kit > 0 ? 1200 : 0)) ?? [0, 0, 0]
  if (!bookBands(w, picks))
    throw new Error('A weekend can always pay for its cheapest bands.')
  robotBuilds(w, habits)
  openGates(w)
  let nextLook = 0
  let nextLine = 6
  for (;;) {
    const events: FieldEvent[] = []
    const state = step(w, events)
    seen?.(w, events)
    if (state === 'over')
      return
    if (state === 'trouble') {
      const [first, second] = TROUBLES[w.asking]!.ways
      const way = habits.answers === 'free' ? (first.cost <= second.cost ? 0 : 1) : habits.answers === 'paid' ? (first.cost > second.cost ? 0 : 1) : habits.answers
      answerTrouble(w, way as 0 | 1, [])
      continue
    }
    // Looks up about as often as a person does.
    if (w.t < nextLook)
      continue
    nextLook = w.t + 1.2
    if (habits.crews) {
      const job = oldestJob(w)
      if (job)
        sendCrew(w, job)
    }
    const stuck = habits.pulls ? w.people.find(person => person.stuck > 0) : undefined
    if (stuck) {
      pullOut(w, stuck.id, [])
      continue
    }
    if (habits.tractor && w.t > nextLine && w.tractor.path.length === 0) {
      const line = bestLine(w)
      if (line && sendTractor(w, line))
        nextLine = w.t + 4
      continue
    }
    if (habits.straw && freeCrews(w).length > 1 && w.money > 600) {
      let worst: [number, number] | null = null
      let most = 0.55
      for (let y = 4; y < GH - 1; y += 2) {
        for (let x = 1; x < GW - 1; x += 2) {
          const mud = w.solid[at(x, y)] ? 0 : squareMud(w, x, y)
          if (mud > most) {
            most = mud
            worst = [x + 0.5, y + 0.5]
          }
        }
      }
      if (worst)
        throwStraw(w, ...worst)
    }
  }
}

export function robotWeekend(seed: number, habits: Habits, field: FieldIndex = 0, seen?: (w: Weekend, events: FieldEvent[]) => void): { weekend: Weekend, results: DayResult[] } {
  const w = startWeekend({ seed, field })
  for (;;) {
    robotDay(w, habits, seen)
    if (!nextDay(w))
      return { weekend: w, results: w.results }
  }
}
