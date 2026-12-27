import type { Answer, Customer, Outcome, Save, StallDay, Village } from '@ld/little-fixing-core'
import { eveningWith, openPitch, pitchToday, stallClosed, stallDay, stallPackedUp, whoStops } from '@ld/little-fixing-core'

/**
 * One evening on the stall, or one Wednesday in the lane. It is worked out once, when the page first opens, and nothing goes in the save until
 * the last person has their answer: then all of it goes in together, with the rule that also refuses a second time.
 */
export interface Evening {
  day: number
  stall: StallDay
  people: Customer[]
  answers: Answer[]
  /** What you put at the front, whether it was right or not. */
  front?: string
  /** Once it is over: how many things went, and what they came to. */
  takings: { sold: number, money: number } | null
}

const countOf = (stock: Save['stock']) => Object.values(stock).reduce((sum, count) => sum + count, 0)

/**
 * The stall, for as long as the game is running. Leave half way (B, or the Controls page over the top) and the answers so
 * far wait here, so you carry on with the next person. If the app itself closes, nothing was sold: the same evening comes
 * up again from the first of them.
 */
export function createStall(village: Village) {
  let evening: Evening | null = null

  /** Whether the rule would still take it: not once it is over, nor if what they picked up has gone out of the box since. */
  const isGood = (save: Save, { stall, answers }: Evening) => stallClosed(village, save, stall, answers).save !== save

  /** Whoever comes, for what you have put out. Nobody at all when that is nothing. */
  function drawn(save: Save, front?: string): Evening | null {
    const stall = front === undefined ? stallDay(village, save) : eveningWith(village, save, front)
    return stall.talkers.length === 0 ? null : { day: save.day, stall, people: whoStops(village, save, stall.talkers), answers: [], ...front !== undefined && { front }, takings: null }
  }

  const hasStarted = ({ answers, front }: Evening) => answers.length > 0 || front !== undefined

  /** Somebody has had an answer tonight, or been and had a look at what is at the front, so what is on the table is on the table. */
  const hasBegun = (save: Save): boolean => evening?.day === save.day && hasStarted(evening) && isGood(save, evening)

  /** You leave the rest to whoever minds it, who tells everybody what is on the ticket. */
  function closed(from: Evening, save: Save): Evening {
    const after = stallClosed(village, save, from.stall, from.answers).save
    return { ...from, takings: { sold: countOf(save.stock) - countOf(after.stock), money: after.cash - save.cash } }
  }

  return {
    hasBegun,

    /** Tonight’s, as you left it. Null when there is no stall now, or nothing in the box to put on it. */
    tonight(save: Save): Evening | null {
      if (hasBegun(save))
        return evening
      evening = openPitch(save) ? drawn(save) : null
      return evening
    },

    /** This is at the front, and there is no thinking again: they have seen it. */
    withFront(save: Save, front: string): Evening | null {
      evening = openPitch(save) ? drawn(save, front) : null
      return evening
    },

    /** The next person has their answer. With the last one, the evening is over, and this is what it came to. */
    withAnswer(from: Evening, save: Save, says: Answer): Evening {
      const answers = [...from.answers, says]
      return answers.length < from.people.length ? { ...from, answers } : closed({ ...from, answers }, save)
    },

    closed,

    keep(next: Evening) {
      evening = next
    },

    /** You opened it, went off, and it is time to pack up or you are going to bed. Null when there is nothing left to see to. */
    packUp(save: Save): Outcome | null {
      if (evening?.day !== save.day)
        return null
      // You may have changed your mind about what goes out, if nobody had their answer yet.
      const tonight = hasStarted(evening) ? evening : drawn(save)
      if (!tonight)
        return null
      const outcome = stallPackedUp(village, save, tonight.stall, tonight.answers)
      return outcome.save === save ? null : outcome
    },

    /** What the stall took goes in with the rest of the day's money, before you see what it came to. */
    beforeBed(outcome: Outcome): Outcome {
      const { then } = outcome
      const packed = typeof then === 'object' && then.kind === 'bedtime' ? this.packUp(outcome.save) : null
      return packed ? { ...packed, then } : outcome
    },

    /** Packed up, if the time to came round between one save and the next: a minute later, or an hour on the railcar. */
    packUpIfOver(before: Save, after: Save): Outcome | null {
      const closes = pitchToday(after)?.closes ?? 0
      return before.minute < closes && after.minute >= closes ? this.packUp(after) : null
    },
  }
}

export type StallKeeper = ReturnType<typeof createStall>
/** As much of it as the page needs. */
export type Stall = Pick<StallKeeper, 'hasBegun' | 'tonight' | 'withFront' | 'withAnswer' | 'closed' | 'keep'>
