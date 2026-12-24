import type { AdviceAction, FullTimeContext, MatchReport, ReportMoment } from '@ld/pixel-pitch-core'
import { ScreenDialog } from '@ld/mobile-ui'
import { fullTime, matchAdvice, momentLabel } from '@ld/pixel-pitch-core'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useCatalogue, useClub, useGameConfig } from '../../queries/use-game'
import { canWatch, visibleReport } from '../../replays/available'
import { sceneOf } from '../../replays/from-report'
import { paintScene } from '../../replays/paint'
import { ReplayPlayer } from '../../replays/ReplayPlayer'
import { FavouriteStar } from '../history/FavouriteStar'
import { LiveMoments } from './LiveMoments'
import { MatchTimeline } from './MatchTimeline'
import { Milestones } from './Milestones'

/** Where each suggestion goes. None changes the line-up: the manager does that there, and confirms it. */
const ROUTE: Record<AdviceAction, string> = {
  'view-league': '/league',
  'change-team': '/squad',
  'review-lineup': '/squad',
  'compare-formations': '/squad',
  'improve-chemistry': '/squad',
  'improve-squad': '/packs',
}

interface Playing { moments: readonly ReportMoment[], start: number, playAll: boolean }

/** The featured moment, still, on the moment of the shot. Tapping it plays it. */
function FeaturedStill({ report, moment, onPlay }: { report: MatchReport, moment: ReportMoment, onPlay: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useMemo(() => sceneOf(report, moment), [report, moment])
  useEffect(() => {
    if (scene)
      paintScene(canvas.current, scene, scene.move.impact)
  }, [scene])
  if (!scene)
    return null
  const label = momentLabel(report, moment)
  return (
    <button type="button" className="relative block w-full bg-[#070b1e] text-left shadow-[0_0_0_3px_#354988]" aria-label={`Watch ${label}`} onClick={onPlay}>
      <canvas ref={canvas} width={480} height={270} className="pixel block aspect-video w-full" aria-hidden="true" />
      <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <span className="flex size-16 items-center justify-center bg-base-200/80 text-3xl text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]">▶</span>
      </span>
      <span className="block px-3 py-1.5 text-lg">{label}</span>
    </button>
  )
}

/**
 * Full time from the saved report: the headline, the moment that mattered (tap to watch), the highlights, a timeline
 * of what was recorded and what made the difference, with one thing to do next. Shown under the result and what it paid;
 * Continue stays pinned below, so none of this has to be watched. A match from the history leaves the advice out (`advice`):
 * it is about the club as it is now.
 */
export function FullTimeCard({ report, favourite, context, headline = true, advice: advise = true }: { report: MatchReport, favourite?: boolean, context?: FullTimeContext, headline?: boolean, advice?: boolean }) {
  const config = useGameConfig()
  const navigate = useNavigate()
  const { lookup } = useCatalogue()
  const club = useClub()
  const [playing, setPlaying] = useState<Playing | null>(null)
  const shown = useMemo(() => fullTime(visibleReport(report, config), config, context), [report, config, context])
  const game = club.data
  const advice = useMemo(() => matchAdvice({ report, players: lookup, config, club: game ? { state: game.club.state, cards: game.cards } : undefined }), [report, lookup, config, game])
  const chances = useMemo(() => report.moments.filter(moment => canWatch(moment, config)), [report, config])

  useEffect(() => {
    telemetry.track('full_time_viewed', { headline: shown.headline.kind, featured: shown.featured !== null })
  }, [report.id, report.revision, shown.headline.kind, shown.featured])

  if (!config.matchday.switches.fullTime)
    return null

  const historic = ['cup-winners', 'promoted'].includes(shown.headline.kind) || report.milestones?.some(mark => mark.stat === 'trophies')
  const dramatic = ['late-winner', 'comeback', 'upset-win', 'through-on-penalties'].includes(shown.headline.kind)
  const pin = config.matchday.switches.history && favourite !== undefined
  const open = (from: 'featured' | 'reel' | 'all' | 'timeline' | 'live', moments: readonly ReportMoment[], start = 0, playAll = false) => {
    telemetry.track('highlight_played', { from })
    setPlaying({ moments, start, playAll })
  }

  return (
    <section className={`flex flex-col gap-3 border-2 p-3 ${historic ? 'border-warning bg-raised' : dramatic ? 'border-accent bg-raised' : 'border-primary bg-base-100'}`} aria-label="Full time">
      {/* A screen that says what the result means itself (a cup tie) leaves the headline out. */}
      {(headline || pin) && (
        <div className="flex items-center gap-2">
          <h2 className={`min-w-0 flex-1 text-center font-display ${historic ? 'text-base text-warning' : dramatic ? 'text-base text-accent' : 'text-sm text-primary'}`}>
            {historic && <span aria-hidden="true">★ </span>}
            {headline ? shown.headline.text : 'Match highlights'}
          </h2>
          {pin && <FavouriteStar id={report.id} favourite={favourite} label="this match" />}
        </div>
      )}
      {shown.featured ? <FeaturedStill report={report} moment={shown.featured} onPlay={() => open('featured', [shown.featured!])} /> : null}
      {shown.reel.length > 0
        ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-accent min-h-12 h-auto px-2 py-2 text-base whitespace-normal" onClick={() => open('reel', shown.reel, 0, true)}>Watch highlights</button>
              <button type="button" className="btn btn-outline min-h-12 h-auto px-2 py-2 text-base whitespace-normal" onClick={() => open('all', chances)}>All moments</button>
            </div>
          )
        : null}
      <MatchTimeline
        entries={shown.timeline}
        minutes={config.match.minutes}
        playable={chances}
        onOpen={id => open('timeline', chances, Math.max(0, chances.findIndex(moment => moment.id === id)))}
      />
      {config.matchday.switches.replays && <LiveMoments report={report} chances={chances} onWatch={(moments, start) => open('live', moments, start)} />}
      <Milestones milestones={report.milestones ?? []} />
      {advise && advice.observations.length > 0
        ? (
            <div className="flex flex-col gap-1.5" aria-label="The difference">
              <h3 className="font-display text-xs text-muted">The difference</h3>
              {advice.observations.map(item => <p key={item.kind} className="text-lg leading-snug">{item.text}</p>)}
              {advice.action
                ? (
                    <button
                      type="button"
                      className="btn btn-outline mt-1 h-12 text-lg"
                      onClick={() => {
                        telemetry.track('full_time_action', { action: advice.action!.kind })
                        void navigate(ROUTE[advice.action!.kind])
                      }}
                    >
                      {advice.action.label}
                    </button>
                  )
                : null}
            </div>
          )
        : null}
      <ScreenDialog open={playing !== null} title="Highlights" onClose={() => setPlaying(null)}>
        {playing ? <ReplayPlayer report={report} moments={playing.moments} start={playing.start} playAll={playing.playAll} onClose={() => setPlaying(null)} /> : null}
      </ScreenDialog>
    </section>
  )
}
