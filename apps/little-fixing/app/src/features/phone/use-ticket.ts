import type { Line } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { StoreTrouble, TicketOffice, TicketPrice } from '@/lib/ticket-store'
import { ticketBought } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { getGame } from '@/game/game'
import { count } from '@/lib/counts'
import { buyTicket, findTicket, loadPrice, TEST_WORDS, ticketOffice } from '@/lib/ticket-store'

/** Everything the store can say, each in a line. Nothing is said when you change your mind. */
const ASKING = 'Asking the store for the price.'
const LOOKING = 'Looking for it.'
const BUYING = 'Over to the store.'
const WAITING = 'Waiting for a grown-up’s yes, or the bank’s. Then press “I have one”.'
const NONE = 'No ticket on this store account. Is there another one you use?'
const SHUT = 'The ticket isn’t on sale yet.'
const NO_PRICE: Record<StoreTrouble, string> = {
  offline: 'No connection, so no price. Try again when there is one.',
  failed: 'The store isn’t answering. Try again in a bit.',
}
const NOT_FOUND: Record<StoreTrouble, string> = {
  offline: 'No connection, so nobody can look. Try again when there is one.',
  failed: 'The store isn’t answering. Try again in a bit.',
}
const FOUND = 'There it is. One ticket, and it’s yours.'
const AFTER_BUYING: Record<Awaited<ReturnType<typeof buyTicket>>, string> = {
  bought: '',
  found: FOUND,
  cancelled: '',
  pending: WAITING,
  offline: 'The connection went. If you were charged, press “I have one”.',
  failed: 'That didn’t go through. If you were charged, press “I have one”.',
}

/**
 * A button that is off while the store thinks loses its place, and a keyboard is left nowhere. It gets it back after, or
 * the page does when the button is still off. Not if you have moved on by yourself.
 */
function useKeepPlace(isBusy: boolean) {
  const place = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (isBusy) {
      place.current = document.activeElement as HTMLElement | null
      return
    }
    for (const next of [place.current, place.current?.closest<HTMLElement>('[role="dialog"]')]) {
      if (document.activeElement === document.body)
        next?.focus({ preventScroll: true })
    }
  }, [isBusy])
}

/** "I have one", here and in Settings: gives you the ticket if the store knows you bought it, or says why not. */
export function useFinding(office: TicketOffice, onFound: () => void) {
  const [words, setWords] = useState('')
  const [isLooking, setLooking] = useState(false)
  useKeepPlace(isLooking)
  const find = async () => {
    if (office !== 'store')
      return setWords(office === 'test' ? TEST_WORDS : SHUT)
    setLooking(true)
    setWords(LOOKING)
    const found = await findTicket()
    setLooking(false)
    setWords(found === 'found' ? FOUND : found === 'none' ? NONE : NOT_FOUND[found])
    if (found === 'found')
      onFound()
  }
  return { words, setWords, isLooking, find: () => void find() }
}

/** Only for somebody who has said yes to counting. A free ticket and one you had already are not a sale. */
function countSale() {
  count('ticket_bought', { minutes: Math.round((getGame()?.session.kept().played ?? 0) / 60) })
}

/** The ticket page's whole conversation with the store. */
export function useTicket({ act }: Pick<PageProps<'ticket'>['play'], 'act'>) {
  const [office] = useState(ticketOffice)
  /** What the store wants for it. Null while it is being asked, and where there is no store. */
  const [price, setPrice] = useState<TicketPrice | null>(null)
  const [isBuying, setBuying] = useState(false)
  useKeepPlace(isBuying)
  /** Somebody has still to say yes. Buying it again would only ask them twice. */
  const [isWaiting, setWaiting] = useState(false)
  const isHere = useRef(true)

  // The store can take its time. If you have wandered off by then the ticket is still yours, and no other page is shut for it.
  const give = (first: Line[]) => act((before) => {
    const { save, says } = ticketBought(before)
    return { save, says: [...first, ...says] }
  }, !isHere.current)
  const finding = useFinding(office, () => give([{ who: null, words: FOUND }]))
  const { words, setWords, isLooking } = finding

  const [asked, setAsked] = useState(0)
  useEffect(() => {
    isHere.current = true
    if (office === 'store')
      void loadPrice().then(found => isHere.current && setPrice(found))
    return () => {
      isHere.current = false
    }
  }, [office, asked])

  const askAgain = () => {
    setPrice(null)
    setAsked(asked + 1)
  }

  const buy = async (option: string) => {
    setBuying(true)
    setWords(BUYING)
    const result = await buyTicket(option)
    setBuying(false)
    setWaiting(result === 'pending')
    setWords(AFTER_BUYING[result])
    if (result === 'bought') {
      countSale()
      give([])
    }
    // The store would not sell it twice. It is yours, with nothing to pay, and it is not a sale.
    if (result === 'found')
      give([{ who: null, words: FOUND }])
  }

  const isBusy = isBuying || isLooking
  const main = (): { words: string, isShut: boolean, onPress: () => void } => {
    if (office === 'test')
      return { words: 'Take the ticket', isShut: false, onPress: () => give([]) }
    if (price?.kind === 'for-sale')
      return { words: `Buy the ticket, ${price.price}`, isShut: isBusy || isWaiting, onPress: () => void buy(price.option) }
    if (price)
      return { words: 'Try again', isShut: isBusy, onPress: askAgain }
    return { words: 'Buy the ticket', isShut: true, onPress: () => {} }
  }

  const standing = office === 'test' ? TEST_WORDS : office === 'shut' ? SHUT : price === null ? ASKING : price.kind === 'for-sale' ? '' : NO_PRICE[price.kind]
  return { main: main(), says: words || standing, isBusy, find: finding.find }
}
