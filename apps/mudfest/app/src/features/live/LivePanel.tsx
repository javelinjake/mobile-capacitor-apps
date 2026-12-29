import type { FestivalView } from '@/lib/game/festival'
import { freeCrews, MUD, oldestJob, onStage, raining } from '@ld/mudfest-core'
import { Fill, Panel } from '@/components/poster'
import { playSound } from '@/lib/audio'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'
import { lineFor, metersOf } from '@/lib/game/live'
import { cash, JOB_WORDS, timeWords } from '@/lib/words'

const METERS = [['mood', 'Mood', 'bg-primary'], ['mud', 'Mud', 'bg-mud'], ['lines', 'Lines', 'bg-secondary']] as const

/** Who is on, or why nobody is. */
function actWords(view: FestivalView): string {
  const w = view.weekend!
  const { slot, band, on, into } = onStage(w)
  if (slot < 0)
    return 'Gates are open'
  if (slot > 2)
    return 'That’s it. Everybody’s off home'
  if (on)
    return `${band!.name} ${band!.name.startsWith('DJ') || band!.name === 'Sheila' ? 'is' : 'are'} on`
  return w.silentUntil > w.t ? 'No music' : into < 12 ? `${band!.name} are late` : 'Changing over'
}

/** Three bars, who is on, and the two buttons that change how fast it all goes. */
export function LiveMeters({ view }: { view: FestivalView }) {
  const w = view.weekend!
  const meters = metersOf(w)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <p className="mf-shadow min-w-0 flex-1 truncate text-base font-semibold">
          <span className="ld-tabular text-primary">{timeWords(w.t)}</span>
          {` ${raining(w) ? '☂ ' : ''}${actWords(view)}`}
        </p>
        <button type="button" aria-pressed={view.fast} aria-label="Twice as fast" className={`btn min-h-11 min-w-11 px-3 text-base ${view.fast ? 'btn-secondary' : 'btn-neutral'}`} onClick={() => festival.setFast(!view.fast)}>×2</button>
        <button type="button" aria-label="Pause" className="btn btn-neutral min-h-11 min-w-11 px-3" data-testid="pause" onClick={() => festival.setPaused(true)}>
          <span aria-hidden="true" className="flex gap-1">
            <span className="h-4 w-1.5 bg-current" />
            <span className="h-4 w-1.5 bg-current" />
          </span>
        </button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {METERS.map(([key, label, colour]) => (
          <span key={key} className="mf-shadow flex flex-col gap-1 text-sm font-semibold">
            {label}
            <Fill label={label} of={meters[key]} className={colour} />
          </span>
        ))}
      </div>
    </div>
  )
}

/** One line saying what to do, a button that sends a crew, and one that throws straw. */
export function LivePanel({ view }: { view: FestivalView }) {
  const { weekend: w, career, note, straw } = view
  if (!w)
    return null
  const line = lineFor({ weekend: w, career, note, straw })
  const free = freeCrews(w).length
  const job = oldestJob(w)
  const waiting = w.jobs.filter(({ sent }) => !sent).length
  const canSend = job !== undefined && free > 0
  return (
    <Panel className="!pt-1.5 !gap-1.5">
      {/* Always two lines tall: the field is fitted to what this panel leaves, and must not jump when the words change. */}
      <p className={`flex h-12 items-center justify-center text-center text-lg leading-6 font-semibold text-balance ${line.loud ? 'text-primary' : ''}`} aria-live="polite" data-testid="line">{line.text}</p>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          className={`btn h-14 flex-nowrap justify-between px-4 ${canSend ? 'btn-primary' : 'btn-neutral'}`}
          aria-disabled={!canSend}
          data-haptics="none"
          data-testid="send-crew"
          onClick={() => {
            if (!job)
              return
            playSound(festival.sendCrew() ? 'sent' : 'no')
            haptics.tick('medium')
          }}
        >
          <span className="truncate text-lg">{job ? JOB_WORDS[job.type] : 'No jobs'}</span>
          <span className="flex shrink-0 items-center gap-2">
            {waiting > 1 ? <span className="text-base">{`+${waiting - 1}`}</span> : null}
            <span role="img" aria-label={`${free} of 3 crews free`} className="flex gap-1">
              {[0, 1, 2].map(crew => <HardHat key={crew} free={crew < free} />)}
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-pressed={straw}
          className={`btn h-14 w-28 flex-col gap-0 ${straw ? 'btn-secondary' : 'btn-neutral'}`}
          disabled={!straw && (free === 0 || w.money < MUD.strawCost)}
          onClick={() => festival.holdStraw(!straw)}
        >
          <span className="text-lg leading-5">Straw</span>
          <span className="text-sm leading-4 font-medium">{straw ? 'Cancel' : cash(MUD.strawCost)}</span>
        </button>
      </div>
    </Panel>
  )
}

function HardHat({ free }: { free: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-6 ${free ? '' : 'opacity-25'}`}>
      <path fill="currentColor" d="M3 16.5h18a1 1 0 0 1 0 2.8H3a1 1 0 0 1 0-2.8zM4.4 15.3a7.6 7.6 0 0 1 5-7v3.5h1.2V6.4c0-.6.6-1 1.4-1s1.4.4 1.4 1v5.4h1.2V8.3a7.6 7.6 0 0 1 5 7z" />
    </svg>
  )
}
