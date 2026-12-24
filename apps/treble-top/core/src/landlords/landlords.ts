import type { Landlord, LandlordId, Pub } from './types'
import { distance } from '../board/board'
import { LANDLORD } from '../numbers'

export const LANDLORDS: readonly Landlord[] = [
  {
    id: 'sheila',
    name: 'Big Sheila',
    says: 'That bull’s been shut for years.',
    rule: 'The bull’s shut. The middle scores nothing.',
    ease: 1,
    refuses: hit => distance(hit) < LANDLORD.bigSheila.shut,
  },
  {
    id: 'twins',
    name: 'The Twins',
    says: 'We don’t like the same thing twice. Do we? We don’t.',
    rule: 'No number counts twice in the same turn.',
    ease: LANDLORD.theTwins.ease,
    refuses: (hit, { match }) => match.hits.slice(match.hits.length - match.inThisTurn).some(each => each.number === hit.number),
  },
  {
    id: 'norm',
    name: 'Spinning Norm',
    says: 'I like it best when it’s going round.',
    rule: 'The board turns after every dart.',
    ease: LANDLORD.spinningNorm.ease,
    turns: LANDLORD.spinningNorm.places,
  },
  {
    id: 'dot',
    name: 'Dim Dot',
    says: 'I could find that board in the dark.',
    rule: 'The lights go out while you throw.',
    ease: LANDLORD.dimDot.ease,
    dark: LANDLORD.dimDot.wander,
  },
  {
    id: 'stan',
    name: 'Old Stan',
    says: 'Three darts? We only ever had two.',
    rule: 'Two darts a turn, not three.',
    ease: LANDLORD.oldStan.ease,
    dartsInATurn: LANDLORD.oldStan.dartsInATurn,
  },
  {
    id: 'trev',
    name: 'Treble Trev',
    says: 'Singles? Not in here, mate.',
    rule: 'Singles score nothing.',
    ease: LANDLORD.trebleTrev.ease,
    refuses: hit => hit.times === 1,
  },
]
const BY_ID = new Map(LANDLORDS.map(landlord => [landlord.id as string, landlord]))

export const PUBS: readonly Pub[] = [
  { id: 'anchor', name: 'The Anchor', free: true, landlords: ['sheila', 'twins'] },
  { id: 'lamb', name: 'The Lamb and Flag', free: false, landlords: ['norm', 'dot'] },
  { id: 'crooked', name: 'The Crooked Arm', free: false, landlords: ['stan', 'trev'] },
]

export const isLandlordId = (id: string): id is LandlordId => BY_ID.has(id)

export function landlordById(id: LandlordId): Landlord {
  return BY_ID.get(id)!
}
