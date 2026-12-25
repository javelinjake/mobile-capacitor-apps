import type { LookId } from '@ld/mother-dough-core'
import type { ReactNode } from 'react'
import { useId } from 'react'

/** A cloth, gathered over the rim. */
const CLOTH = 'M-80 16Q-84 4 -74 0Q-60 -26 0 -26Q60 -26 74 0Q84 4 80 16Q40 8 0 8Q-40 8 -80 16Z'
const STRIPES = 'M-60 -8l12 12M-34 -18l22 24M-4 -24l28 30M30 -22l24 24'
const String = () => <path d="M-70 10Q0 0 70 10" className="stroke-string" strokeWidth="5" fill="none" />

function Striped({ colour }: { colour: string }) {
  return (
    <>
      <path d={CLOTH} className={colour} />
      <path d={STRIPES} className="stroke-white" strokeWidth="4" opacity=".55" />
      <String />
    </>
  )
}

function Paper() {
  return (
    <>
      <path d="M-80 18L-84 2L-72 0Q-58 -26 0 -26Q58 -26 72 0L84 2L80 18L62 9L44 16L22 8L0 15L-22 8L-44 16L-62 9Z" className="fill-cloth-paper" />
      <path d="M-46 -16L-52 4M-20 -22L-24 2M18 -22L24 2M46 -16L52 4" className="stroke-string" strokeWidth="2.5" opacity=".5" />
      <String />
      {/* Tied twice. */}
      <path d="M0 5q-16 -14 -20 -2q0 8 20 2q16 -14 20 -2q0 8 -20 2M0 5l-9 14M0 5l9 14" className="stroke-string" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

function Sky() {
  return (
    <>
      <path d={CLOTH} className="fill-cloth-pale" />
      <path d="M-54 0a8 8 0 0 1 8 -9a10 10 0 0 1 18 1a7 7 0 0 1 2 8ZM8 -9a7 7 0 0 1 8 -7a10 10 0 0 1 17 2a6 6 0 0 1 1 5Z" className="fill-white" />
      <String />
    </>
  )
}

function Picnic() {
  const id = useId()
  return (
    <>
      <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" className="fill-white" />
        <rect width="8" height="16" className="fill-cloth-red" opacity=".6" />
        <rect width="16" height="8" className="fill-cloth-red" opacity=".6" />
      </pattern>
      <path d={CLOTH} fill={`url(#${id})`} />
      <String />
    </>
  )
}

/** Pulled down over the rim, with the foot flopped to one side. */
function Sock() {
  return (
    <>
      <path d="M-74 10C-80 -34 -52 -52 -10 -50C30 -48 52 -46 84 -34C108 -24 106 2 82 2C70 2 62 -2 52 -4L74 10Z" className="fill-cloth-green" />
      <path d="M-46 -40L-38 8M-6 -50L-2 8M32 -47L28 2" className="stroke-white" strokeWidth="11" />
      <path d="M84 -34C108 -24 106 2 82 2C74 2 70 0 66 -1C70 -12 74 -26 84 -34Z" className="fill-white" />
      <path d="M-79 2H79V26Q0 34 -79 26Z" className="fill-cloth-green" />
      <path d="M-60 6V24M-42 6V26M-24 6V27M-6 6V28M12 6V28M30 6V27M48 6V26M66 6V24" className="stroke-white" strokeWidth="2.5" opacity=".5" />
    </>
  )
}

function Bobble() {
  return (
    <>
      <circle cy="-44" r="15" className="fill-white" />
      <path d="M-9 -50l5 5M4 -53l1 7M9 -41l-6 1M-8 -38l6 -1" className="stroke-cloth-pale" strokeWidth="3" strokeLinecap="round" />
      <path d="M-72 8Q-70 -34 0 -34Q70 -34 72 8Z" className="fill-cloth-blue" />
      <path d="M-62 -10l12 -10l12 10l12 -10l12 10l12 -10l12 10l12 -10l12 10l12 -10l12 10" className="stroke-white" strokeWidth="4" fill="none" strokeLinejoin="round" />
      <rect x="-79" y="2" width="158" height="24" rx="10" className="fill-cloth-mustard" />
      <path d="M-60 6V22M-40 6V22M-20 6V22M0 6V22M20 6V22M40 6V22M60 6V22" className="stroke-white" strokeWidth="3" opacity=".55" />
    </>
  )
}

function ShowerCap() {
  return (
    <>
      <path d="M-78 12Q-94 -8 -74 -18Q-62 -38 -34 -33Q0 -48 34 -33Q62 -38 74 -18Q94 -8 78 12Z" className="fill-white" opacity=".85" />
      {[[-52, -12], [-28, -24], [-6, -10], [16, -28], [36, -12], [58, -18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" className="fill-cloth-pale" />)}
      <path d="M-82 14q7 -9 14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t14 0t10 0" className="stroke-cloth-pale" strokeWidth="6" fill="none" strokeLinecap="round" />
    </>
  )
}

function ClipTop() {
  return (
    <>
      <path d="M-70 6V-4Q-70 -16 -56 -16H56Q70 -16 70 -4V6Z" className="fill-white" opacity=".9" />
      <path d="M-74 11H74" className="stroke-cloth-mustard" strokeWidth="7" strokeLinecap="round" />
      <path d="M-82 -6V36M82 -10V30Q82 44 72 44M56 -20H82V-4" className="stroke-steel" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  )
}

function TinLid() {
  return (
    <>
      <rect x="-80" y="-14" width="160" height="30" rx="7" className="fill-cloth-red" />
      <path d="M-72 1H72" className="stroke-cloth-mustard" strokeWidth="5" />
    </>
  )
}

function TeapotLid() {
  return (
    <>
      <circle cy="-24" r="9" className="fill-white" />
      <path d="M-62 12Q-58 -16 0 -18Q58 -16 62 12Z" className="fill-white" opacity=".85" />
      <path d="M-70 12H70" className="stroke-white" strokeWidth="7" strokeLinecap="round" />
    </>
  )
}

const COVERS: Record<LookId, () => ReactNode> = {
  red: () => <Striped colour="fill-cloth-red" />,
  blue: () => <Striped colour="fill-cloth-blue" />,
  green: () => <Striped colour="fill-cloth-green" />,
  mustard: () => <Striped colour="fill-cloth-mustard" />,
  blackout: () => <Striped colour="fill-cloth-blackout" />,
  paper: Paper,
  sky: Sky,
  picnic: Picnic,
  sock: Sock,
  bobble: Bobble,
  shower: ShowerCap,
  clip: ClipTop,
  tin: TinLid,
  teapot: TeapotLid,
}

/** What goes over the top of the jar. It comes off when he is over the top of it himself. */
export function Cover({ look }: { look: LookId }) {
  const Picture = COVERS[look]
  return <Picture />
}

/** What the jar has beside or around it, for the two that aren't ordinary jars. Drawn after what's inside. */
export function Around({ look }: { look: LookId }) {
  if (look === 'tin') {
    return (
      <>
        <path fillRule="evenodd" d="M-74 14H74V196Q74 216 54 216H-54Q-74 216 -74 196ZM-44 48Q-56 48 -56 60V186Q-56 198 -44 198H44Q56 198 56 186V60Q56 48 44 48Z" className="fill-cloth-red" />
        <rect x="-56" y="48" width="112" height="150" rx="12" fill="none" className="stroke-cloth-mustard" strokeWidth="5" />
      </>
    )
  }
  if (look === 'teapot') {
    return (
      <>
        <path d="M74 62Q116 58 112 106Q108 152 74 150" className="stroke-white" strokeWidth="11" fill="none" strokeLinecap="round" />
        <path d="M-74 152Q-104 140 -106 74L-116 60L-94 58Q-90 104 -74 108Z" className="fill-white" opacity=".9" />
      </>
    )
  }
  return null
}
