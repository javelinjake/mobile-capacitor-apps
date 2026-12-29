import type { JobId, PersonId } from '@ld/flea-market-core'
import type { CSSProperties } from 'react'
import type { Stander } from './crowd'
import { JOBS } from '@ld/flea-market-core'
import { useMemo } from 'react'
import { standing } from '@/components/art/people'
import { crowdFor } from './crowd'
import { hallFile } from './hall-file'
import { layersFor, PEOPLE } from './layers'
import { weatherOn } from './weather'

const DRIPS = [0, 0.45, 0.9, 1.35]
const MOTES = [[60, 250, 0], [130, 210, 3], [205, 280, 6], [275, 230, 1.5], [340, 260, 4.5], [170, 330, 7.5]] as const

/** Numbers handed to the stylesheet, which works in the picture’s own units. */
const place = (values: Record<string, number>) => Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value])) as CSSProperties

interface HallPictureProps {
  day: number
  jobsDone: number
  soldTo: Partial<Record<PersonId, number>>
  /** A job that has just been paid for, which comes in while you watch. */
  mending?: JobId | null
}

/**
 * The market hall, as it is after this many jobs. It fills whatever it is put in, and the sign is always clear of the
 * clock and the camera at the top of a phone.
 */
export function HallPicture({ day, jobsDone, soldTo, mending = null }: HallPictureProps) {
  const isDone = (id: JobId) => JOBS.findIndex(job => job.id === id) < jobsDone
  const layers = layersFor(jobsDone, mending)
  const crowd = useMemo(() => crowdFor({ day, jobsDone, soldTo }), [day, jobsDone, soldTo])

  return (
    <div className="hall" data-weather={weatherOn(day)} role="img" aria-label={`The market hall, with ${jobsDone} of ${JOBS.length} jobs done`}>
      <div className="hall-sky"><span className="hall-clouds" /></div>
      <div className="hall-art">
        {layers.map(({ file, isNew }) => file === PEOPLE
          ? <Crowd key={file} crowd={crowd} />
          : <img key={file} src={hallFile(file)} alt="" draggable={false} decoding="sync" className={`hall-layer ${isNew ? 'hall-new' : ''}`} />)}
        {isDone('roof') ? null : DRIPS.map(after => <span key={after} className="hall-drip" style={place({ after })} />)}
        {isDone('clock')
          ? (
              <svg viewBox="-20 -20 40 40" className="hall-clock" fill="none" strokeLinecap="round">
                <path d="M0 0L5 -8.5" className="stroke-ink" strokeWidth="2.6" />
                <path d="M0 1L-2 -14" className="stroke-ink" strokeWidth="1.8" />
                <path d="M0 4V-15" className="hall-second stroke-stripe" strokeWidth="0.9" />
                <circle r="1.8" className="fill-ink" />
              </svg>
            )
          : null}
        {isDone('tea-bar') ? [0, 1.1].map(after => <span key={after} className="hall-steam" style={place({ after })} />) : null}
        {MOTES.map(([across, down, after]) => <span key={after} className="hall-mote" style={place({ across, down, after })} />)}
        {mending ? <span className="hall-dust" /> : null}
      </div>
    </div>
  )
}

function Crowd({ crowd }: { crowd: readonly Stander[] }) {
  return [...crowd].sort((a, b) => a.feet - b.feet).map(({ who, across, feet, wanders, delay }) => (
    <img key={who} src={standing(who)} alt="" draggable={false} decoding="sync" className="hall-person" style={place({ across, feet, wanders, delay })} />
  ))
}
