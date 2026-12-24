import type { PictureId, RegularId } from '@ld/any-other-business-core'
import type { ReactElement, Ref } from 'react'
import { regular } from '@ld/any-other-business-core'
import { COUNCIL, PROPS } from '../palette'
import { Church, Door } from './buildings'
import { AnyDuck, At, Bird } from './place'
import { BallotBox, Bench, BinOfSigns, CakeTable, Calendar, LakeSign, Pothole } from './things'
import { Car, ChipVan, Ferry } from './vehicles'

const PHOTO = { width: 326, height: 196 }

/** A road, or a field if you squint. */
function Street() {
  return <path d="M0 150H326" stroke={COUNCIL.white} strokeWidth="4" strokeDasharray="22 16" />
}

function Water() {
  return (
    <>
      <path d="M0 132H326V196H0Z" fill={PROPS.water} />
      <path d="M20 164q14 -10 28 0t28 0M210 178q14 -10 28 0t28 0" fill="none" stroke={COUNCIL.white} strokeWidth="5" strokeLinecap="round" />
    </>
  )
}

interface Photo { Drawing: (props: { who: RegularId }) => ReactElement, of: string }

const PHOTOS: Record<PictureId, Photo> = {
  'portrait': {
    of: 'caught off guard',
    Drawing: ({ who }) => (
      <>
        <circle cx="163" cy="90" r="118" fill={COUNCIL.white} opacity="0.4" />
        <Bird who={who} x={172} y={212} scale={0.82} />
      </>
    ),
  },
  'car': {
    of: 'with a parked car and a ticket',
    Drawing: ({ who }) => (
      <>
        <Street />
        <At x={128} y={156}><Car hasTicket /></At>
        <Bird who={who} x={272} y={186} scale={0.5} />
      </>
    ),
  },
  'lake': {
    of: 'beside the lake, which is a pond',
    Drawing: ({ who }) => (
      <>
        <Water />
        <At x={76} y={160}><LakeSign /></At>
        <Bird who={who} x={218} y={196} scale={0.66} />
      </>
    ),
  },
  'ferry': {
    of: 'aboard the pond ferry',
    Drawing: ({ who }) => (
      <>
        <Water />
        <Bird who={who} x={166} y={138} scale={0.44} />
        <At x={164} y={172} scale={1.15}><Ferry /></At>
      </>
    ),
  },
  'van': {
    of: 'outside a chip van',
    Drawing: ({ who }) => (
      <>
        <Street />
        <At x={120} y={180} scale={0.95}><ChipVan /></At>
        <Bird who={who} x={280} y={190} scale={0.46} />
      </>
    ),
  },
  'door': {
    of: 'in front of a blue door',
    Drawing: ({ who }) => (
      <>
        <At x={106} y={186}><Door /></At>
        <Bird who={who} x={252} y={196} scale={0.6} />
      </>
    ),
  },
  'church': {
    of: 'outside St Drake’s',
    Drawing: ({ who }) => (
      <>
        <At x={126} y={176} scale={0.72}><Church hasHole /></At>
        <Bird who={who} x={268} y={194} scale={0.52} />
      </>
    ),
  },
  'calendar': {
    of: 'with a copy of the calendar',
    Drawing: ({ who }) => (
      <>
        <At x={104} y={190}><Calendar /></At>
        <Bird who={who} x={244} y={200} scale={0.62} />
      </>
    ),
  },
  'bench': {
    of: 'with the bench, which has turned round',
    Drawing: ({ who }) => (
      <>
        <At x={112} y={178} scale={1.1}><Bench /></At>
        <Bird who={who} x={262} y={192} scale={0.56} />
      </>
    ),
  },
  'cake': {
    of: 'defending a cake stall',
    Drawing: ({ who }) => (
      <>
        <Bird who={who} x={246} y={190} scale={0.6} />
        <At x={116} y={190}><CakeTable /></At>
      </>
    ),
  },
  'statue': {
    of: 'and a statue of Mr Featherstone',
    Drawing: ({ who }) => (
      <>
        <path d="M54 196V150H180V196ZM66 150V136H168V150Z" fill={COUNCIL.white} stroke={PROPS.iron} strokeWidth="4" strokeLinejoin="round" />
        <Bird who="featherstone" x={114} y={138} scale={0.48} />
        <Bird who={who} x={262} y={194} scale={0.46} />
      </>
    ),
  },
  'pothole': {
    of: 'with a pothole that has a garden in it',
    Drawing: ({ who }) => (
      <>
        <Street />
        <Bird who={who} x={284} y={172} scale={0.5} />
        <At x={126} y={188} scale={1.05}><Pothole /></At>
      </>
    ),
  },
  'sign': {
    of: 'and a bin full of signs',
    Drawing: ({ who }) => (
      <>
        <At x={108} y={188} scale={1.05}><BinOfSigns /></At>
        <Bird who={who} x={246} y={194} scale={0.58} />
      </>
    ),
  },
  'ballot-box': {
    of: 'watching ducks queue to vote',
    Drawing: ({ who }) => (
      <>
        <At x={86} y={188} scale={1.1}><BallotBox /></At>
        <AnyDuck x={182} y={190} scale={0.36} />
        <AnyDuck x={230} y={190} scale={0.36} />
        <Bird who={who} x={288} y={192} scale={0.5} />
      </>
    ),
  },
}

interface EchoPictureProps {
  picture: PictureId
  who: RegularId
  ref?: Ref<SVGSVGElement>
  className?: string
}

/** The photo on the front page. It is drawn in colour, and printed in grey because The Echo has one ink. */
export function EchoPicture({ picture, who, ref, className = '' }: EchoPictureProps) {
  const { Drawing, of } = PHOTOS[picture]
  return (
    <svg ref={ref} viewBox={`0 0 ${PHOTO.width} ${PHOTO.height}`} width={PHOTO.width} height={PHOTO.height} className={`block ${className}`} role="img" aria-label={`Black and white photo of ${regular(who).name} ${of}`}>
      <rect width={PHOTO.width} height={PHOTO.height} fill={PROPS.stone} />
      <path d="M0 120H326V196H0Z" fill={PROPS.stoneShade} />
      <Drawing who={who} />
    </svg>
  )
}
