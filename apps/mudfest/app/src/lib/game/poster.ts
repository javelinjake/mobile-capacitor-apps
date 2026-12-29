import type { FieldEvent, FieldIndex, Weekend } from '@ld/mudfest-core'
import { bookBands, churn, DAY, openGates, putKit, startWeekend, step, tread } from '@ld/mudfest-core'

/** Dark, and the headliner is on. */
const FROM = DAY.firstBand + 2 * (DAY.bandPlays + DAY.changeover) + 6
const TO = DAY.seconds - 8

/**
 * What runs behind the title: Saturday night with no boards down, in front of the headliner, for ever. The crowd obeys the
 * same rules as in a real day; only the clock goes round.
 */
export class Poster {
  readonly weekend: Weekend
  private readonly events: FieldEvent[] = []

  constructor(field: FieldIndex, seed = 11) {
    const w = startWeekend({ seed, field, money: 99_999 })
    w.day = 1
    bookBands(w, [1, 1, 1])
    putKit(w, 'chips', 0, 6)
    putKit(w, 'slide', 12, 9)
    openGates(w)
    w.due = []
    w.wet = 0.8
    churn(w, 2, 3, 13, 9, 0.62)
    churn(w, 6, 9, 9, 20, 0.5)
    // Everybody is already in, and most of them are at the front.
    for (const person of w.people) {
      const spread = (person.id * 0.6180339) % 1
      const row = Math.floor(person.id / 15)
      person.in = true
      person.late = 0
      person.mood = 0.7 + spread * 0.3
      person.muck = spread * 0.7
      person.x = 1.2 + ((person.id * 0.777 + row * 0.37) % 12.6)
      person.y = 3.5 + row * 0.42 + spread * 0.3
      if (w.solid[Math.floor(person.y) * 15 + Math.floor(person.x)])
        person.y = 13 + spread * 3
      tread(w, person.x, person.y, 0.6)
    }
    w.t = FROM
    this.weekend = w
  }

  step() {
    const { weekend: w } = this
    this.events.length = 0
    if (w.t > TO)
      w.t = FROM
    // Nobody is sent to empty these loos.
    for (const stall of w.stalls)
      stall.uses = 0
    step(w, this.events)
  }
}
