import type { Job } from './job-words'
import type { Shown } from '@/game/shown'
import { village } from '@ld/little-fixing-core'
import { iconUrl } from '@/world/art/icons'
import { portraitUrl } from '@/world/art/people'
import { elsewhere, emptyWords, jobsIn } from './job-words'

/** Everybody who has asked for something, and how far it has got. */
export function People({ shown, onShow }: { shown: Shown, onShow: (part: string | null) => void }) {
  const { save, room } = shown
  const others = elsewhere(village, save, room)
  const jobs = jobsIn(village, shown)
  return (
    <>
      {jobs.length > 0
        ? <ul aria-label="People">{jobs.map(job => <JobRow key={job.id} job={job} onShow={onShow} />)}</ul>
        : <p className="py-3 text-lg">{emptyWords(village, save, others !== '')}</p>}
      {others
        ? <p className="py-3 text-lg text-base-content/80">{others}</p>
        : jobs.length > 0 ? <p className="py-3 text-lg text-base-content/80">Nobody else needs you today.</p> : null}
    </>
  )
}

function JobRow({ job, onShow }: { job: Job, onShow: (part: string | null) => void }) {
  const { id, who, title, clue, next, isToStart, canShow, isShown, isFollowed } = job
  return (
    <li className="lf-row" aria-current={isShown ? 'true' : undefined}>
      <span className="lf-face">
        {who
          ? <img src={portraitUrl(who)} alt="" width={42} height={54} />
          : <img src={iconUrl(id)} alt="" width={42} height={42} className="mb-2" />}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        {isShown ? <p className="lf-mark">You’re on this one</p> : null}
        <h2 className="text-lg">{title}</h2>
        <p className="text-sm text-base-content/80">{clue}</p>
      </div>
      <div className="lf-next">
        <p className={isToStart ? 'text-speaker' : 'text-primary'}>{next}</p>
        {isFollowed
          ? <button type="button" className="btn btn-outline shrink-0 px-3" aria-label={`Stop showing me: ${title}`} onClick={() => onShow(null)}>Stop</button>
          : canShow ? <button type="button" className="btn btn-primary shrink-0 px-3" aria-label={`Show me: ${title}`} onClick={() => onShow(id)}>Show me</button> : null}
      </div>
    </li>
  )
}
