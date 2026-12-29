import type { Happened, Move, PersonId, StallView } from '@ld/flea-market-core'
import type { Fresh } from './Board'
import type { Outcome } from './outcome'
import type { Stall } from './stall'
import type { Target } from './use-drag'
import { inPounds, isSame, keyOf, LINES, personById, wantsOne } from '@ld/flea-market-core'
import { useState } from 'react'
import { haptics } from '@/lib/haptics'
import { useSave } from '@/lib/save/game'
import { playSound, playThing, say } from '@/lib/sounds/sounds'
import { wordsAtTheEnd } from './outcome'

/** What a sale means for somebody you already know: whether it beats the most they have ever paid. */
function isBest(mostPaid: Partial<Record<PersonId, number>>, happened: Happened): boolean {
  if (happened.kind !== 'sold')
    return false
  const before = mostPaid[happened.sale.who]
  return before !== undefined && happened.sale.price > before
}

/** What is picked up, what has just happened, and what to say about it. The stall itself is on the save. */
export function useStallScreen(stall: Stall) {
  const { found, mostPaid } = useSave()
  const [picked, setPicked] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [fresh, setFresh] = useState<Fresh | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const { view, facing } = stall

  /** Shows a thing arriving in a space. */
  function show(after: StallView, at: number, isMade: boolean) {
    const held = after.board[at]
    if (!held)
      return
    setFresh({ id: held.id, isMade, isNew: !stall.isFair && !found.includes(keyOf(held)) })
    playSound(isMade ? 'dust' : 'van', isMade ? 0.9 : 0.6)
    playThing(LINES[held.line]!.id)
    if (isMade)
      haptics.tick('medium')
  }

  function tap(move: Move): Happened {
    const { happened, view: after } = stall.tap(move)
    setNote('')
    setPicked(null)
    if (happened.kind === 'out' || happened.kind === 'made')
      show(after, happened.at, happened.kind === 'made')
    return happened
  }

  function getOneOut() {
    if (tap({ kind: 'van' }).kind === 'nothing' && view.van > 0)
      setNote('No room. Put two together, or let the scrap man have one.')
  }

  function putDown(from: number, to: number) {
    const held = view.board[from]
    if (tap({ kind: 'put', from, to }).kind === 'moved' && held)
      playThing(LINES[held.line]!.id)
  }

  function scrap(at: number) {
    const happened = tap({ kind: 'scrap', at })
    if (happened.kind === 'scrapped') {
      playSound('scrap', 0.7)
      setNote(`The scrap man gave you ${inPounds(happened.price)}.`)
    }
  }

  /** Talks to somebody, if you have got what they want. The one picked up is the one that is sold. */
  function meet(place: number, held = picked) {
    const customer = view.here[place]
    if (!customer)
      return
    const thing = held === null ? null : view.board[held]
    const at = held !== null && thing && isSame(thing, customer.wants) ? held : customer.readyAt
    setPicked(null)
    if (at === null) {
      setNote(wantsOne(personById(customer.who), customer.wants))
      say(customer.who, customer.says)
      return
    }
    setNote('')
    stall.face({ at, place: place as 0 | 1 | 2 })
    say(customer.who, customer.says)
  }

  function tapSpace(at: number) {
    const held = view.board[at] ?? null
    if (picked === null) {
      if (!held)
        return
      setPicked(at)
      setNote('')
      playThing(LINES[held.line]!.id)
    }
    else if (picked === at) {
      setPicked(null)
    }
    else {
      putDown(picked, at)
    }
  }

  function drop(from: number, target: Target) {
    if (target.kind === 'customer')
      meet(target.place, from)
    else if (target.at !== from)
      putDown(from, target.at)
  }

  /** One price, or their offer. */
  function settle(move: Extract<Move, { kind: 'ask' | 'take' }>) {
    const customer = view.here[move.place]
    if (!customer)
      return
    const { happened, view: after } = stall.tap(move)
    if (happened.kind === 'sold' || happened.kind === 'gone') {
      const ended: Outcome = { happened, customer, isRecord: !stall.isFair && isBest(mostPaid, happened) }
      setOutcome(ended)
      say(customer.who, wordsAtTheEnd(ended))
      playSound(happened.kind === 'sold' ? 'coins' : 'door')
      haptics.buzz(happened.kind === 'sold' ? 'success' : 'warning')
    }
    else if (happened.kind === 'more' || happened.kind === 'cross') {
      say(customer.who, after.here[move.place]?.says ?? '')
      if (happened.kind === 'cross')
        haptics.tick('heavy')
    }
  }

  const facingCustomer = facing ? view.here[facing.place] ?? null : null
  return {
    picked,
    note,
    fresh,
    outcome,
    haggling: facing && facingCustomer && !outcome ? { facing, customer: facingCustomer } : null,
    getOneOut,
    scrap,
    meet,
    tapSpace,
    drop,
    /** A thing has been lifted off the stall, so nothing else is picked. */
    lift: () => {
      setPicked(null)
      setNote('')
    },
    ask: (price: number) => facing && settle({ kind: 'ask', ...facing, price }),
    take: () => facing && settle({ kind: 'take', ...facing }),
    leave: () => stall.face(null),
    finish: () => setOutcome(null),
  }
}
