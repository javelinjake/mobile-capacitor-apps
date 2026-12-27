import type { AreaId, PlaceId, Save } from '../rules/types'
import type { Shut } from './types'
import { isSandbankOpen, isTideOut } from '../rules/beach'
import { isPartyOn } from '../rules/party'
import { isRedBoatOut } from '../story/when'

/** What is in the way between one place and the next, until you have mended it. */

type Way = (save: Save) => Shut | null

function shutUntil(area: AreaId, words: string): Way {
  return save => save.open.includes(area) ? null : { says: [words] }
}

/** Nobody mentions buying a ticket until Len’s tram has its lever back. With one already, there is nothing to wait for. */
function untilTheTram(words: string): Way {
  return save => save.hasTicket || save.fitted['tram-lever'] ? null : { says: [words] }
}

/** Past the high street, you need the ticket as well, once there is nothing else in the way. */
function withTicket(...ways: Way[]): Way {
  return (save) => {
    for (const way of ways) {
      const shut = way(save)
      if (shut)
        return shut
    }
    return save.hasTicket ? null : { offers: 'ticket' }
  }
}

function boughtFirst(place: PlaceId, already: PlaceId[]): Way {
  return save => already.includes(save.place) ? null : { buys: place }
}

/** She has to be there to row it, and two evenings of the year she is somewhere else. It is only ever until the morning. */
function sandbank(save: Save): Shut | null {
  if (!isSandbankOpen(save))
    return { says: ['Mags’s little boat. It’s tied up with a knot you’d need Mags for.'] }
  if (isPartyOn(save))
    return { says: ['Mags’s little boat. She’s round at yours, with everybody else. It’ll take you out in the morning.'] }
  return isRedBoatOut(save) ? { says: ['Mags’s little boat. She’s out past the light in the red one. It’ll take you out in the morning.'] } : null
}

export const ways = {
  beach: (save: Save) => isTideOut(save) ? null : { says: ['The tide’s right up to the wall along there. It’ll go out when it’s ready. Give it a few days.'] },
  sandbank,
  harbour: withTicket(shutUntil('harbour', 'The way to the harbour. Nobody’s mended the path since the tram stopped.')),
  allotments: withTicket(
    shutUntil('allotments', 'The allotments gate. It’s locked, and Pat has the key.'),
    untilTheTram('The allotments gate. It’s unlocked, and waiting for Len’s tram, the same as everybody else.'),
  ),
  pier: shutUntil('pier', 'The pier gates. They open when the big wheel turns, and it doesn’t.'),
  station: shutUntil('station', 'The station gates. The clock over them has one hand, and no idea.'),
  works: shutUntil('works', 'Unit 4. It’s been shut for as long as anybody will talk about.'),
  observatory: shutUntil('observatory', 'The gate to the hill path. It only opens from the other side.'),
  garage: boughtFirst('garage', ['garage', 'shop', 'works-1', 'works-2', 'works-3']),
  shop: boughtFirst('shop', ['shop', 'works-1', 'works-2', 'works-3']),
}
