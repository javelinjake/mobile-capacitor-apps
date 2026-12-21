import type { GameResponse } from '@ld/pixel-pitch-core'
import { BottomActions } from '@ld/mobile-ui'
import { useCallback, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { kitOf } from '../../lib/club'
import { useCupWatch } from '../../lib/cup-watch'
import { useMatchReport } from '../../queries/use-reports'
import { FullTimeCard } from '../full-time/FullTimeCard'
import { MatchTextReplay } from '../MatchTextReplay'
import { RewardText } from '../RewardText'
import { Crest } from '../sprites'

/**
 * A cup tie told as a match, like a league one: the scoreboard, the moments as they come, and at full time what the
 * tie means (through, out, or on to penalties) and what it paid. The result is already settled by the server when this
 * opens, so Skip to full time and leaving lose nothing. Opened straight after Play the tie; with nothing to watch (the
 * app reopened here) it goes back to the cups.
 */
export function CupTieWatch({ game }: { game: GameResponse }) {
  const watch = useCupWatch(store => store.watch)
  const navigate = useNavigate()
  const [ended, setEnded] = useState(false)
  const [speed, setSpeed] = useState(1)
  const end = useCallback(() => setEnded(true), [])
  const saved = useMatchReport(watch?.reportId ?? null)

  if (!watch)
    return <Navigate to="/league?tab=cups" replace />

  const { fixture, opponent } = watch
  // The tie stays in the store until the next one replaces it: clearing it here would send this page to the cups
  // before the navigation lands.
  const onward = () => navigate(watch.next.to, { replace: true })
  // The saved report, once it tells the same score as the tie on screen.
  const report = saved.data && saved.data.report.score[0] === fixture.goalsFor && saved.data.report.score[1] === fixture.goalsAgainst ? saved.data.report : null
  const result = (
    <>
      <section className="flex flex-col gap-1.5 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Tie result">
        <span className={`text-xl font-bold ${fixture.result === 'win' ? 'text-success' : fixture.result === 'loss' ? 'text-error' : 'text-warning'}`}>{watch.headline}</span>
        {watch.detail ? <span className="text-sm">{watch.detail}</span> : null}
        {watch.rewards.length > 0 ? <span className="flex flex-wrap gap-2">{watch.rewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span> : null}
      </section>
      {report ? <FullTimeCard report={report} favourite={saved.data?.favourite} headline={false} /> : null}
    </>
  )

  return (
    <div className="flex flex-col gap-3">
      <MatchTextReplay
        report={report}
        fixture={fixture}
        clubName={game.club.name}
        crest={<Crest crest={game.club.crest} kit={kitOf(game)} scale={2} />}
        rivalBadge={opponent.club ? <Crest crest={opponent.club.crest} kit={[opponent.club.kitPrimary, opponent.club.kitSecondary]} scale={2} /> : undefined}
        result={result}
        label={watch.label}
        ended={ended}
        onEnd={end}
        speed={speed}
      />
      <BottomActions className="border-t-4! border-slate! bg-chrome!">
        {ended
          ? <button type="button" className="btn btn-primary h-13 w-full text-lg" onClick={onward}>{watch.next.label}</button>
          : (
              <div className="flex gap-2.5">
                <button type="button" className="btn btn-outline h-13 w-18 text-lg" aria-pressed={speed === 2} aria-label={speed === 2 ? 'Speed: twice as fast' : 'Speed: normal'} onClick={() => setSpeed(speed === 2 ? 1 : 2)}>
                  {speed === 2 ? 'x2' : 'x1'}
                </button>
                <button type="button" className="btn btn-accent h-13 flex-1 text-lg" onClick={end}>Skip to full time</button>
              </div>
            )}
      </BottomActions>
    </div>
  )
}
