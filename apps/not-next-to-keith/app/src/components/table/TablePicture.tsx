import type { Clash, Person, Playing, Seating, Wedding } from '@ld/not-next-to-keith-core'
import type { ReactNode } from 'react'
import type { Mood } from '../faces/looks'
import { isCouple, PEOPLE_IDS, whoIsIn } from '@ld/not-next-to-keith-core'
import { EmptyChair, TakenChair } from './EmptyChair'
import { BOARD, chairAt, chairNumbers, directionTo } from './geometry'
import { Guest } from './Guest'
import { RoomFeatures, TableTop } from './TableTop'
import { Zigzag } from './Zigzag'

export interface TablePictureProps {
  wedding: Wedding
  seating: Seating
  pencil?: Playing['pencil']
  /** Chairs to point at. */
  lit?: readonly number[]
  /** Who is picked up. */
  held?: Person | null
  /** Who is in somebody's hand, and so not drawn in their chair. */
  dragged?: Person | null
  clashes?: readonly Clash[]
  /** Everybody in a broken clue. They look cross. */
  unhappy?: readonly Person[]
  names?: boolean
  /** The words under the cake, the kitchen and so on. */
  featureNames?: boolean
  /** The wedding is done: everyone is pleased. */
  finished?: boolean
  /** Everybody turns to look at Keith. */
  lookAtKeith?: boolean
  /** Something for the middle of the table. */
  children?: ReactNode
}

/** What a table looks like when nothing in particular is going on. */
const QUIET = {
  pencil: {} as Playing['pencil'],
  lit: [] as readonly number[],
  clashes: [] as readonly Clash[],
  unhappy: [] as readonly Person[],
}

function moodOf(person: Person, { finished, unhappy = QUIET.unhappy }: TablePictureProps): Mood {
  if (finished)
    return 'pleased'
  return unhappy.includes(person) ? 'cross' : 'usual'
}

/** The whole table as one picture. It only draws: what happens when it is touched is up to the screen. */
export function TablePicture(props: TablePictureProps) {
  const { wedding, seating, held = null, dragged = null, names = true, featureNames = true, lookAtKeith = false, children } = props
  const { pencil = QUIET.pencil, lit = QUIET.lit, clashes = QUIET.clashes } = props
  const { seats } = wedding
  // Always in the same order, whoever moved last. A picture that is taken out and put back does not slide.
  const seated = PEOPLE_IDS.filter(person => seating[person] !== undefined && person !== dragged)
  const clashing = clashes.flatMap(clash => clash.people)
  const keith = seating.keith

  function looking(person: Person) {
    if (!lookAtKeith || keith === undefined || person === 'keith')
      return undefined
    return directionTo(chairAt(seating[person]!, seats), chairAt(keith, seats))
  }

  return (
    <svg viewBox={`0 0 ${BOARD.width} ${BOARD.height}`} className="block h-full w-full overflow-visible" aria-hidden="true">
      <TableTop seats={seats} />
      <RoomFeatures wedding={wedding} named={featureNames} />
      {children}
      {chairNumbers(seats).map((chair) => {
        const at = chairAt(chair, seats)
        const isLit = lit.includes(chair)
        const sitting = whoIsIn(seating, chair)
        if (sitting === undefined || sitting === dragged)
          return <EmptyChair key={chair} at={at} lit={isLit} pencilled={sitting === undefined ? pencil[chair] : undefined} />
        return isLit ? <TakenChair key={chair} at={at} /> : null
      })}
      {seated.map(person => (
        <Guest
          key={person}
          person={person}
          at={chairAt(seating[person]!, seats)}
          mood={moodOf(person, props)}
          married={isCouple(wedding, person)}
          looking={looking(person)}
          named={names}
          held={held === person}
          ringed={clashing.includes(person)}
        />
      ))}
      {clashes.map(clash => <Zigzag key={clash.people.join('-')} chairs={clash.chairs} seats={seats} />)}
    </svg>
  )
}
