import type { Job } from './job-words'
import type { Shown } from '@/game/shown'
import { village } from '@ld/little-fixing-core'
import { iconUrl } from '@/world/art/icons'
import { portraitUrl } from '@/world/art/people'
import { elsewhere, emptyWords, jobsIn, leftForAnotherDay } from './job-words'

/** Everybody who has asked for something, and how far it has got. Side quests come under the repairs: they can wait. */
export function People({ shown, onShow }: { shown: Shown, onShow: (part: string | null) => void }) {
  const { save, room } = shown
  const others = elsewhere(village, save, room)
  const { jobs, quests } = jobsIn(village, shown)
  const left = leftForAnotherDay(village, save)
  return (
    <>
      {jobs.length > 0 ? <ul aria-label="People">{jobs.map(job => <JobRow key={job.id} job={job} heading="h2" onShow={onShow} />)}</ul> : null}
      {jobs.length + quests.length === 0 ? <p className="py-3 text-lg">{emptyWords(village, save, others !== '')}</p> : null}
      {quests.length > 0
        ? (
            <section aria-label="Side quests" className="mt-3">
              <h2 className="text-lg text-primary">Side quests</h2>
              <ul>{quests.map(quest => <JobRow key={quest.id} job={quest} heading="h3" onShow={onShow} />)}</ul>
            </section>
          )
        : null}
      {others
        ? <p className="py-3 text-lg text-base-content/80">{others}</p>
        : jobs.length + quests.length > 0 ? <p className="py-3 text-lg text-base-content/80">Nobody else needs you today.</p> : null}
      {left ? <p className="pb-3 text-lg text-base-content/80">{left}</p> : null}
    </>
  )
}

function JobRow({ job, heading: Heading, onShow }: { job: Job, heading: 'h2' | 'h3', onShow: (part: string | null) => void }) {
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
        <Heading className="text-lg">{title}</Heading>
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
