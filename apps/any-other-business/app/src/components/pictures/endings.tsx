import type { EndingId } from '@ld/any-other-business-core'
import type { ReactElement, Ref } from 'react'
import { BIRDS } from '../birds/birds'
import { COUNCIL, PROPS } from '../palette'
import { Bunting, Chamber, Green, Pond, Sea, Table } from './backdrops'
import { Cathedral, Door, Lighthouse, Manor } from './buildings'
import { AnyDuck, At, Bird } from './place'
import { AdmiralHat, BallotBox, Bench, Calendar, ChainOfOffice, Chair, Chips, Clock, Coins, Petition, Play, Sheet, Teacup } from './things'
import { Car, Clamp, CountyVan, Ferry } from './vehicles'

/** The two ducks in a row face each other. */
const VOTERS = [
  { x: 104, y: 201, scale: 0.5 },
  { x: 286, y: 201, scale: 0.5, isFlipped: true },
  { x: 197, y: 178, scale: 0.46 },
  { x: 193, y: 178, scale: 0.46, isFlipped: true },
  { x: 68, y: 292, scale: 0.62 },
  { x: 322, y: 292, scale: 0.62, isFlipped: true },
  { x: 177, y: 283, scale: 0.6 },
  { x: 213, y: 283, scale: 0.6, isFlipped: true },
]

function DucksMajority() {
  return (
    <>
      <Chamber />
      {VOTERS.map(voter => <AnyDuck key={`${voter.x} ${voter.y}`} {...voter} isVoting />)}
      <Bird who="gerald" x={220} y={290} scale={0.62} />
      <Table />
    </>
  )
}

function ResidentsEmpty() {
  return (
    <>
      <Chamber />
      <Bird who="brenda" x={60} y={292} scale={0.7} isFlipped />
      <Bird who="rook" x={338} y={292} scale={0.7} />
      <Table />
      <At x={196} y={330} scale={1.08}><Petition /></At>
    </>
  )
}

function ResidentsFull() {
  return (
    <>
      <Green />
      <Bunting />
      <Bird who="dot" x={62} y={262} scale={0.56} isFlipped />
      <Bird who="olive" x={150} y={250} scale={0.5} />
      <Bird who="maureen" x={330} y={256} scale={0.56} />
      <At x={196} y={322} scale={1.3}><Car paint={COUNCIL.ink} /></At>
      <path d="M92 252V214" stroke={PROPS.iron} strokeWidth="4" />
      <path d="M92 214L124 224L92 234Z" fill={COUNCIL.mustard} />
    </>
  )
}

function BudgetEmpty() {
  return (
    <>
      <Green weather="dusk" />
      <Bird who="nigel" x={66} y={318} scale={0.68} isFlipped />
      <Bird who="clive" x={326} y={318} scale={0.68} />
      <At x={196} y={262} scale={1.05}><Bench /></At>
      <rect x="172" y="300" width="46" height="14" rx="2" fill={COUNCIL.mustard} stroke={PROPS.gold} strokeWidth="3" />
    </>
  )
}

function BudgetFull() {
  return (
    <>
      <Green />
      <At x={260} y={270} scale={1.15}><CountyVan /></At>
      <At x={330} y={322} scale={0.5}><CountyVan /></At>
      <Bird who="sandra" x={84} y={322} scale={0.76} isFlipped />
      <At x={186} y={326} scale={0.9}><Coins /></At>
    </>
  )
}

function EchoEmpty() {
  return (
    <>
      <Chamber lightX={250} />
      <path d="M250 0V72" stroke={COUNCIL.haze} strokeWidth="3" />
      <path d="M228 88Q250 54 272 88Z" fill={COUNCIL.mustard} />
      <circle cx="250" cy="92" r="9" fill={COUNCIL.sand} />
      <At x={250} y={318} scale={0.95}><Chair /></At>
      <path d="M0 0L112 0M0 0L98 42M0 0L70 76M0 0L34 104M0 0V112M40 0Q34 14 35 15Q24 24 25 27Q12 34 13 38Q4 38 0 40M78 0Q68 26 68 29Q48 46 49 53Q24 66 24 73Q8 72 0 78M108 0Q94 36 94 40Q66 64 67 73Q34 92 33 101Q12 100 0 108" fill="none" stroke={COUNCIL.haze} strokeWidth="2" opacity="0.7" />
      <g transform="translate(96 330) rotate(-14)"><Sheet /></g>
    </>
  )
}

function EchoFull() {
  const Brenda = BIRDS.brenda
  return (
    <>
      <Chamber />
      <Bird who="kev" x={56} y={304} scale={0.6} isFlipped />
      <Bird who="olive" x={334} y={304} scale={0.62} />
      <g transform="translate(195 164) rotate(-4)">
        <rect x="-82" y="-146" width="164" height="290" rx="22" fill={PROPS.iron} stroke={COUNCIL.haze} strokeWidth="4" />
        <rect x="-70" y="-124" width="140" height="244" rx="6" fill={COUNCIL.sand} />
        <g transform="translate(-84 -22) scale(0.54)"><Brenda /></g>
        <At x={0} y={-66}><Play /></At>
        <path d="M-70 98H70V114Q70 120 64 120H-64Q-70 120 -70 114Z" fill={COUNCIL.stamp} />
        <path d="M-56 109H8" stroke={COUNCIL.white} strokeWidth="6" strokeLinecap="round" />
      </g>
    </>
  )
}

const DEPARTURES = [
  { x: 48, scale: 0.52 },
  { x: 128, scale: 0.44 },
  { x: 196, scale: 0.36 },
  { x: 252, scale: 0.29 },
  { x: 298, scale: 0.23 },
  { x: 336, scale: 0.18 },
]

function DucksLeave() {
  return (
    <>
      <Green weather="dusk" />
      <Pond x={250} y={306} wide={130} />
      {DEPARTURES.map(duck => <AnyDuck key={duck.x} {...duck} y={250} />)}
    </>
  )
}

function FullYear() {
  return (
    <>
      <Chamber />
      <Bunting />
      <Bird who="anand" x={66} y={294} scale={0.62} isFlipped />
      <Bird who="dot" x={326} y={294} scale={0.64} />
      <At x={195} y={330} scale={1.12}><Chair /></At>
      <g transform="translate(97 60) scale(0.67)"><ChainOfOffice /></g>
    </>
  )
}

function DotRelieved() {
  return (
    <>
      <Chamber />
      <At x={196} y={330} scale={1.3}><Chair /></At>
      <Bird who="dot" x={206} y={292} scale={0.92} />
      <path d="M96 262Q150 246 206 262V286H96Z" fill={COUNCIL.mustard} />
      <Table />
      <At x={84} y={287}><Teacup /></At>
    </>
  )
}

function SeaNow() {
  return (
    <>
      <Sea />
      <path d="M250 262Q300 206 390 214V350H230Z" fill={PROPS.grassShade} />
      <At x={318} y={228}><Lighthouse /></At>
      <Bird who="gerald" x={118} y={256} scale={0.5} />
      <At x={120} y={292} scale={1.1}><Ferry /></At>
    </>
  )
}

function Admiral() {
  return (
    <>
      <Green />
      <Pond y={286} wide={215} />
      <At x={78} y={248} scale={0.5}><Ferry /></At>
      <At x={318} y={256} scale={0.62}><Ferry /></At>
      <AnyDuck x={196} y={282} scale={0.76}><AdmiralHat /></AnyDuck>
      <At x={190} y={308} scale={1.15}><Ferry /></At>
    </>
  )
}

function KevChair() {
  return (
    <>
      <Chamber />
      <Bird who="kev" x={206} y={292} scale={1}><ChainOfOffice /></Bird>
      <Table />
      <At x={74} y={286} scale={0.9}><Chips /></At>
      <At x={326} y={286} scale={0.9}><Chips /></At>
    </>
  )
}

function BlueParty() {
  return (
    <>
      <Green />
      <At x={65} y={262} scale={0.72}><Door /></At>
      <At x={195} y={262} scale={0.72}><Door /></At>
      <At x={325} y={262} scale={0.72}><Door /></At>
      <Bird who="pike" x={108} y={330} scale={0.72} />
      <At x={222} y={330} scale={0.8}><BallotBox /></At>
    </>
  )
}

function OliveBetter() {
  return (
    <>
      <Chamber />
      <At x={196} y={330} scale={1.3}><Chair /></At>
      <Bird who="olive" x={210} y={292} scale={0.84} />
      <At x={78} y={104}><Clock /></At>
      <Table />
      <At x={76} y={290} scale={0.7}><Sheet /></At>
      <At x={92} y={290} scale={0.7}><Sheet /></At>
    </>
  )
}

function MrJune() {
  return (
    <>
      <Chamber />
      <Bird who="dot" x={58} y={318} scale={0.66} isFlipped />
      <Bird who="maureen" x={344} y={318} scale={0.66} />
      <At x={197} y={322} scale={1.24}><Calendar /></At>
    </>
  )
}

function NoRecord() {
  return (
    <>
      <Chamber lightX={120} />
      <path d="M208 292V120Q208 88 254 84Q300 88 300 120V292" fill="none" stroke={COUNCIL.haze} strokeWidth="4" strokeDasharray="10 9" />
      <Bird who="rook" x={118} y={292} scale={0.86} />
      <Table />
      <g transform="translate(300 290) rotate(8)"><Sheet isBlank /></g>
    </>
  )
}

function ManorAnnexed() {
  return (
    <>
      <Green weather="night" />
      <circle cx="210" cy="190" r="190" fill={COUNCIL.sand} opacity="0.22" />
      <At x={210} y={256} scale={1.05}><Manor /></At>
      <Bird who="featherstone" x={104} y={326} scale={0.66} isFlipped />
      <path d="M190 336V286M250 336V286M310 336V286M370 336V286M170 300H390M170 318H390" stroke={PROPS.tableEdge} strokeWidth="7" />
    </>
  )
}

function CathedralSomehow() {
  return (
    <>
      <Green />
      <At x={200} y={272} scale={1.06}><Cathedral /></At>
      <Bird who="dove" x={92} y={326} scale={0.5} isFlipped />
    </>
  )
}

function Clamped() {
  return (
    <>
      <Green />
      <At x={128} y={300} scale={1.15}><Car hasTicket /></At>
      <At x={70} y={304} scale={0.8}><Clamp /></At>
      <At x={188} y={304} scale={0.8}><Clamp /></At>
      <Bird who="nigel" x={320} y={308} scale={0.8} />
    </>
  )
}

function HonoraryDuck() {
  return (
    <>
      <Green weather="dusk" />
      <Pond y={300} wide={215} />
      <AnyDuck x={62} y={286} scale={0.5} isVoting isFlipped />
      <AnyDuck x={328} y={286} scale={0.5} isVoting />
      <AnyDuck x={118} y={304} scale={0.44} isFlipped />
      <AnyDuck x={272} y={304} scale={0.44} />
      <AnyDuck x={208} y={308} scale={0.72}><ChainOfOffice /></AnyDuck>
      <path d="M-10 300Q195 322 400 300V350H-10Z" fill={PROPS.water} />
      <path d="M60 330q12 -8 24 0t24 0M260 334q12 -8 24 0t24 0" fill="none" stroke={COUNCIL.white} strokeWidth="4" strokeLinecap="round" />
    </>
  )
}

function PointOfOrder() {
  return (
    <>
      <Chamber />
      <Bird who="rook" x={210} y={292} scale={1} />
      <Table />
      <g transform="translate(66 240) rotate(-10)"><Sheet /></g>
      <g transform="translate(336 240) rotate(10)"><Sheet /></g>
      <g transform="translate(66 118)">
        <path d="M-16 2L-4 14L18 -14" fill="none" stroke={COUNCIL.mustard} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M322 104L350 132M350 104L322 132" stroke={COUNCIL.danger} strokeWidth="9" strokeLinecap="round" />
    </>
  )
}

/** Every one is drawn on this. */
const SCENE = { width: 390, height: 350 }

const SCENES: Record<EndingId, { Drawing: () => ReactElement, label: string }> = {
  'residents-empty': { Drawing: ResidentsEmpty, label: 'A petition so long it reaches the floor, with Brenda and Mr Rook either side of it' },
  'residents-full': { Drawing: ResidentsFull, label: 'A large black car with a flag on it, and three of the village seeing it off' },
  'budget-empty': { Drawing: BudgetEmpty, label: 'Nigel and Clive carrying the memorial bench away' },
  'budget-full': { Drawing: BudgetFull, label: 'A van from the county, a smaller van, and Sandra guarding some coins' },
  'echo-empty': { Drawing: EchoEmpty, label: 'An empty chair in an empty room, with a cobweb and one form' },
  'echo-full': { Drawing: EchoFull, label: 'A phone playing a video of Brenda, with Kev and Olive watching' },
  'ducks-leave': { Drawing: DucksLeave, label: 'Six ducks leaving in a line, in order of height' },
  'ducks-majority': { Drawing: DucksMajority, label: 'Rows of ducks with their wings raised to vote, with Gerald in the chair' },
  'full-year': { Drawing: FullYear, label: 'The chair, under some bunting, wearing the chain of office' },
  'dot-relieved': { Drawing: DotRelieved, label: 'Dot in the chair, on a cushion, with a cup of tea' },
  'sea-now': { Drawing: SeaNow, label: 'Gerald on a ferry at sea, passing a lighthouse' },
  'admiral': { Drawing: Admiral, label: 'A duck in an admiral’s hat, in charge of three ferries' },
  'kev-chair': { Drawing: KevChair, label: 'Kev in the chain of office, with chips for everybody' },
  'blue-party': { Drawing: BlueParty, label: 'A street of blue doors, a ballot box, and Cllr Pike' },
  'olive-better': { Drawing: OliveBetter, label: 'Olive in the chair, on time, with her papers in order' },
  'mr-june': { Drawing: MrJune, label: 'A very large calendar open at June, with Dot and Maureen admiring it' },
  'no-record': { Drawing: NoRecord, label: 'Mr Rook, a blank page, and a dotted outline where the chair was' },
  'manor-annexed': { Drawing: ManorAnnexed, label: 'The manor lit up at night, a new fence, and Mr Featherstone' },
  'cathedral': { Drawing: CathedralSomehow, label: 'A cathedral with five spires, and Rev. Dove in front of it' },
  'clamped': { Drawing: Clamped, label: 'A car with a clamp on both wheels, and Nigel' },
  'honorary-duck': { Drawing: HonoraryDuck, label: 'Ducks gathered at the pond around one in the chain of office' },
  'point-of-order': { Drawing: PointOfOrder, label: 'Mr Rook between two by-laws that can’t both be right' },
}

/** The picture at the top of an ending. */
export function EndingPicture({ id, ref, className = '' }: { id: EndingId, ref?: Ref<SVGSVGElement>, className?: string }) {
  const { Drawing, label } = SCENES[id]
  return (
    <svg ref={ref} viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} width={SCENE.width} height={SCENE.height} className={`block ${className}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={label}>
      <Drawing />
    </svg>
  )
}
