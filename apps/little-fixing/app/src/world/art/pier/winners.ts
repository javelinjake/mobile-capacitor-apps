import type { DuckId } from '@ld/little-fixing-core'
import { DUCKS } from '@ld/little-fixing-core'
import { INK } from '../icons/ink'
import { picture, stamp } from '../paint'

/** The ducks you have won, in a row along the edge of your bath, each in its own place from the first day to the last. */

const PLAIN = [
  '..KKK....',
  '.KHHHK...',
  'OHKHHK.KK',
  'OOHHHKKHK',
  '.KHHHHHHK',
  '.KHHjjjK.',
  '..KKKKK..',
]
const BODY = PLAIN.slice(3)

/** Rows of 9, as many as it needs, standing on the last. The letters are the icons’, with the outline drawn in. */
const SMALL: Record<DuckId, readonly string[]> = {
  'duck-margaret': PLAIN,
  'duck-admiral': ['...KK....', '..KbbK...', 'KKbYYbKK.', 'KbbbbbbK.', '.KKKKKK..', 'OHKHHK.KK', ...BODY],
  'duck-snorkel': ['......RR.', '......R..', '..KKK.R..', '.UUUUUR..', 'OUSKSURKK', 'OORRRRKHK', ...BODY.slice(1)],
  'duck-scarf': [...PLAIN.slice(0, 3), 'OUWUWUKHK', '.KUWUWHHK', '.KHHjUWK.', '..KKKWUK.'],
  'duck-swan': ['.KKK.....', 'KWWWK....', 'OWKWK....', 'OOKWK....', '..KWK....', '..KWK..KK', '.KWWKKKWK', '.KWWWWWWK', '.KWWwwwK.', '..KKKKK..'],
  'duck-glasses': ['..KKK....', '.KHHHK...', 'ONNNNNK.K', 'ONCNCNKHK', '.KHHHHHHK', '.KHHjjjK.', '..KKKKK..'],
  'duck-pigeon': ['..KKK....', '.KDDDK...', 'wDKDDK...', '.KTtTKKK.', '.KccccccK', '.KcccNcNN', '..KvvvvK.', '...k.k...'],
  'duck-crown': ['.k.k.k...', '.kkkkk...', '.RRRRR...', '.KHHHK...', 'OHKHHK.KK', ...BODY],
  'duck-little': ['..KKK....', '.KHHHK...', 'OHKHHKKK.', '.KHHHHHK.', '..KKKKK..'],
}

/** From one to the next. Each one’s beak is over the tail of the one in front. */
const PITCH = 7
const TALL = 10
/** 65 by 10. `row` is the ones you have, by id, with a space between. */
export function paintWinners(row: string) {
  const yours = row.split(' ')
  return picture((DUCKS.length - 1) * PITCH + 9, TALL, (brush) => {
    DUCKS.forEach(({ id }, place) => {
      if (yours.includes(id))
        stamp(brush, SMALL[id], INK, place * PITCH, TALL - SMALL[id].length)
    })
  })
}
