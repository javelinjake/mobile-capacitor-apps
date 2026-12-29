import type { Rng } from '@ld/utils/random/rng'
import type { FieldEvent, Stall, Weekend } from './state'
import { BANDS } from './bands'
import { DAY, GH, GW } from './config'
import { addJob, sendCrew } from './crews'
import { AROUND, forgetFlows } from './flow'
import { shutStall } from './lines'
import { churn, heapUp } from './mud'
import { newPerson, nudge } from './people'
import { onStage, raining, slotStarts } from './show'
import { at, inside, rollsFor } from './state'

/** One way out of a trouble. A cost below nothing is money made. It may return another ending than the usual one. */
export interface Way {
  cost: number
  does: (w: Weekend, events: FieldEvent[]) => 'fined' | void
}

export interface Trouble {
  id: string
  /** While a band is on, in the gap before the last one, or whenever. */
  when: 'act' | 'gap' | 'any'
  /** Whether it makes any sense today. */
  fits?: (w: Weekend) => boolean
  /** Whether it makes any sense at this moment. */
  ready?: (w: Weekend) => boolean
  ways: [Way, Way]
}

const has = (type: Stall['type']) => (w: Weekend) => w.stalls.some(stall => stall.type === type)
const twistOf = (w: Weekend, slot: number) => BANDS[w.bill[slot] ?? 0]!.twist
function nothing() {}
const busiest = (w: Weekend, type: Stall['type']) => w.stalls.filter(stall => stall.type === type && !stall.shut).sort((a, b) => b.line.length - a.line.length || a.id - b.id)[0]

/** Somewhere in the middle of the field that can be fenced off without cutting anybody's way through. */
export function openMiddle(w: Weekend): [number, number] | null {
  let best: [number, number] | null = null
  let least = Infinity
  for (let gy = 9; gy < GH - 3; gy++) {
    for (let gx = 1; gx < GW - 1; gx++) {
      const far = Math.hypot(gx - 7, gy - 12)
      if (far < least && !w.solid[at(gx, gy)] && !w.boards[at(gx, gy)] && AROUND.every(([dx, dy]) => inside(gx + dx, gy + dy) && !w.solid[at(gx + dx, gy + dy)])) {
        least = far
        best = [gx, gy]
      }
    }
  }
  return best
}

export const TROUBLES: readonly Trouble[] = [
  {
    id: 'van',
    when: 'gap',
    fits: w => twistOf(w, 1) !== 'tow',
    ways: [
      { cost: 600, does: nothing },
      { cost: 0, does: w => void (w.silentUntil = Math.max(w.t, slotStarts(2)) + 14) },
    ],
  },
  {
    id: 'power',
    when: 'act',
    fits: w => !w.bill.some(band => BANDS[band]!.twist === 'power'),
    ways: [
      {
        cost: 0,
        does: (w, events) => {
          w.silentUntil = 1e9
          sendCrew(w, addJob(w, 'power', [11.4, 3.6], events))
        },
      },
      { cost: 400, does: w => void (w.silentUntil = w.t + 2) },
    ],
  },
  {
    id: 'barrel',
    when: 'any',
    fits: has('bar'),
    ready: w => busiest(w, 'bar') !== undefined,
    ways: [
      {
        cost: 0,
        does: (w, events) => {
          const bar = busiest(w, 'bar')
          if (!bar)
            return
          shutStall(w, bar)
          sendCrew(w, addJob(w, 'barrel', bar, events))
        },
      },
      { cost: 250, does: w => w.people.forEach(person => void (person.dry *= 0.4)) },
    ],
  },
  {
    id: 'dog',
    when: 'act',
    ways: [
      {
        cost: 0,
        does: (w) => {
          nudge(w, 0.08, true)
          w.silentUntil = w.t + 5
          w.marks.push('dog')
        },
      },
      { cost: 0, does: w => nudge(w, 0.02) },
    ],
  },
  {
    id: 'farmer',
    when: 'act',
    ways: [
      { cost: 0, does: w => nudge(w, -0.1, true) },
      { cost: 300, does: w => void w.marks.push('cow') },
    ],
  },
  {
    id: 'wellies',
    when: 'any',
    ways: [
      { cost: -400, does: w => nudge(w, -0.04) },
      { cost: 200, does: w => nudge(w, 0.05) },
    ],
  },
  {
    id: 'sheep',
    when: 'any',
    ways: [
      { cost: 0, does: (w, events) => void sendCrew(w, addJob(w, 'sheep', [7.5, 12], events)) },
      {
        cost: 0,
        does: (w, events) => {
          nudge(w, 0.05)
          churn(w, 5, 10, 11, 14, 0.3, events)
          w.marks.push('zoo')
        },
      },
    ],
  },
  {
    id: 'vegan',
    when: 'any',
    fits: has('chips'),
    ways: [
      { cost: 150, does: nothing },
      { cost: 0, does: w => nudge(w, -0.05) },
    ],
  },
  {
    id: 'inspector',
    when: 'any',
    fits: has('loos'),
    ways: [
      {
        cost: 0,
        does: (w) => {
          if (!w.jobs.some(job => job.type === 'loos'))
            return
          w.money -= 500
          w.spent += 500
          return 'fined'
        },
      },
      {
        cost: 350,
        does: (w) => {
          for (const stall of w.stalls) {
            if (stall.type === 'loos' && !stall.shut)
              stall.uses = 0
          }
        },
      },
    ],
  },
  {
    id: 'gazebo',
    when: 'any',
    ways: [
      { cost: 0, does: (w, events) => void sendCrew(w, addJob(w, 'gazebo', [2, 9], events)) },
      {
        cost: 0,
        does: (w) => {
          nudge(w, -0.03)
          w.marks.push('gazebo')
        },
      },
    ],
  },
  // The five the spec left to write. The middle three last until the gates shut.
  {
    id: 'wedding',
    when: 'any',
    ways: [
      {
        cost: 200,
        does: (w) => {
          // Fourteen more, delighted, and every one of them will want the loo.
          const rng = rollsFor(w, 'wedding')
          for (let i = 0; i < 14; i++)
            w.people.push({ ...newPerson(w.people.length, rng, 7.1 + (i % 2) * 0.8, 20.2 + i * 0.1, w.t + i * 0.2), mood: 1, dry: 0.8 })
          nudge(w, 0.03)
          w.marks.push('wedding')
        },
      },
      { cost: 0, does: w => nudge(w, -0.03) },
    ],
  },
  {
    id: 'loos',
    when: 'gap',
    fits: has('loos'),
    ready: w => busiest(w, 'loos') !== undefined,
    ways: [
      {
        cost: 0,
        does: (w, events) => {
          const loos = busiest(w, 'loos')
          if (!loos)
            return
          shutStall(w, loos)
          sendCrew(w, addJob(w, 'move', loos, events))
        },
      },
      { cost: 0, does: w => void w.marks.push('sulk') },
    ],
  },
  {
    id: 'badger',
    when: 'any',
    fits: w => openMiddle(w) !== null,
    ways: [
      {
        cost: 0,
        does: (w) => {
          const spot = openMiddle(w)
          if (!spot)
            return
          w.solid[at(...spot)] = 1
          w.holes.push(at(...spot))
          w.marks.push('badger')
          for (const person of w.people) {
            if (Math.floor(person.x) === spot[0] && Math.floor(person.y) === spot[1])
              person.x = spot[0] - 0.05
          }
          nudge(w, 0.03)
          forgetFlows(w)
        },
      },
      {
        cost: 0,
        does: (w, events) => {
          const [gx, gy] = openMiddle(w) ?? [7, 12]
          churn(w, gx - 2, gy - 1, gx + 3, gy + 2, 0.55, events)
          heapUp(w, gx + 0.5, gy + 0.5, 3)
          forgetFlows(w)
        },
      },
    ],
  },
  {
    id: 'rival',
    when: 'any',
    fits: has('chips'),
    ways: [
      { cost: 300, does: nothing },
      {
        cost: 0,
        does: (w) => {
          for (const person of w.people)
            person.food *= 0.5
          w.marks.push('rival')
        },
      },
    ],
  },
  {
    id: 'sunburn',
    when: 'any',
    ready: w => !raining(w),
    ways: [
      {
        cost: 250,
        does: (w) => {
          nudge(w, 0.03)
          w.marks.push('hats')
        },
      },
      {
        cost: -300,
        does: (w) => {
          nudge(w, -0.04)
          for (const person of w.people)
            person.dry += 0.2
          w.marks.push('hats')
        },
      },
    ],
  },
]

/** Two lots of trouble today, at moments that make sense, and nothing that has already happened this weekend. */
export function planTroubles(w: Weekend) {
  const rng: Rng = rollsFor(w, 'trouble')
  const left = TROUBLES.map((_, i) => i).filter(i => !w.hadTroubles.includes(i) && (TROUBLES[i]!.fits?.(w) ?? true))
  w.due = []
  for (let n = 0; n < 2 && left.length > 0; n++) {
    // Only one of the two can be in the gap before the last band.
    const fair = left.filter(i => TROUBLES[i]!.when !== 'gap' || w.due.every(({ trouble }) => TROUBLES[trouble]!.when !== 'gap'))
    const trouble = rng.pick(fair)
    left.splice(left.indexOf(trouble), 1)
    w.hadTroubles.push(trouble)
    const t = TROUBLES[trouble]!.when === 'gap' ? slotStarts(2) - DAY.changeover + 4 : DAY.firstBand + (n ? 72 : 18) + rng.next() * 22
    w.due.push({ trouble, t })
  }
  w.due.sort((a, b) => a.t - b.t)
}

/** Asks about the next trouble if its time has come. One that would make no sense just now waits until it does. */
export function meetTrouble(w: Weekend): boolean {
  const next = w.due[0]
  if (!next || w.t < next.t)
    return false
  const { when, ready } = TROUBLES[next.trouble]!
  if ((when === 'act' && !onStage(w).on) || (ready && !ready(w))) {
    // Too late in the day to matter: it never happened.
    if (w.t > DAY.seconds - 12)
      w.due.shift()
    return false
  }
  w.due.shift()
  w.asking = next.trouble
  return true
}

/** Takes one of the two ways out. You can go into debt for it: the field has to open tomorrow. */
export function answerTrouble(w: Weekend, way: 0 | 1, events: FieldEvent[]): { trouble: number, way: 0 | 1, ending: 'usual' | 'fined' } | null {
  const trouble = TROUBLES[w.asking]
  if (!trouble)
    return null
  const { cost, does } = trouble.ways[way]
  const index = w.asking
  w.money -= cost
  if (cost > 0)
    w.spent += cost
  else
    w.took -= cost
  w.asking = -1
  return { trouble: index, way, ending: does(w, events) ?? 'usual' }
}
