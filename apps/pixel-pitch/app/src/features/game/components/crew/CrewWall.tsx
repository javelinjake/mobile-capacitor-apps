import type { MyCrew } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'
import { useCrewAction } from '../../queries/use-crew'
import { useGameConfig } from '../../queries/use-game'

/** "5m", "3h", "2d": how long ago. */
function ago(at: number, now: number) {
  const minutes = Math.max(0, Math.round((now - at) / 60_000))
  if (minutes < 60)
    return `${minutes}m`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `${hours}h` : `${Math.round(hours / 24)}d`
}

/**
 * The crew wall: the set messages members post for each other. There is no chat, so strangers can cheer each other
 * on without anyone being able to say anything unkind.
 */
export function CrewWall({ crew, now }: { crew: MyCrew, now: number }) {
  const toast = useToast()
  const { crews } = useGameConfig()
  const shout = useCrewAction((id: string) => crewApi.shout(id))
  const [saying, setSaying] = useState(false)
  const wall = crew.wall ?? []
  return (
    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Crew wall">
      <span className="pp-label">Crew wall</span>
      {wall.length > 0
        ? (
            <ul className="flex flex-col gap-1" aria-label="Messages">
              {wall.slice(0, 8).map(entry => (
                <li key={entry.id} className="flex items-baseline gap-2 text-sm">
                  <span className={`shrink-0 font-bold ${entry.self ? 'text-primary' : ''}`}>{entry.self ? 'You' : entry.clubName}</span>
                  <span className="min-w-0 flex-1">{entry.text}</span>
                  <span className="shrink-0 text-xs text-muted tabular-nums">{ago(entry.at, now)}</span>
                </li>
              ))}
            </ul>
          )
        : <span className="text-sm text-muted">Nothing yet. Say hello to your crew.</span>}
      {saying
        ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Say to your crew">
              {crews.shouts.map(entry => (
                <button
                  key={entry.id}
                  type="button"
                  className="btn btn-outline btn-xs min-h-11"
                  disabled={shout.isPending}
                  onClick={() => shout.mutate(entry.id, {
                    onError: error => toast.push(formatError(error), 'error'),
                    onSuccess: () => {
                      telemetry.track('crew_shout_posted', { shout: entry.id })
                      setSaying(false)
                    },
                  })}
                >
                  {entry.text}
                </button>
              ))}
            </div>
          )
        : <button type="button" className="btn btn-outline btn-sm min-h-11" onClick={() => setSaying(true)}>Say something</button>}
      <span className="text-xs text-muted">{`Set messages only: there is no chat. One every ${crews.shoutGapMinutes} minutes.`}</span>
    </section>
  )
}
