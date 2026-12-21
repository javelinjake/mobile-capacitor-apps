import type { GameResponse } from '@ld/pixel-pitch-core'
import { CALENDAR_DAYS, dayIndex, streakStatus } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { rewardWords } from '../lib/reward-words'
import { useGemConfirm } from '../lib/use-gem-confirm'
import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { AdRewardButton } from './AdRewardButton'
import { RewardText } from './RewardText'

/**
 * The 7-day login streak, where the player will see it: seven days with their rewards (day 7 is three Star packs),
 * today's claim in place, and, after a missed day, the choice to keep the streak (free with the League Pass, else
 * for gems, or by watching an ad) or start again at day 1. `compact` leaves out the rules, for the home
 * screen and Welcome back.
 */
export function StreakStrip({ game, compact = false }: { game: GameResponse, compact?: boolean }) {
  const config = useGameConfig()
  const toast = useToast()
  const { state } = game.club
  const status = streakStatus(state.calendar, dayIndex(game.now, config), config)
  const claim = useGameAction(() => gameApi.claimCalendar())
  const keep = useGameAction((via: 'pass' | 'gems') => gameApi.saveStreak(via))
  const gemConfirm = useGemConfirm(state.idle.gems)
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const busy = claim.isPending || keep.isPending
  const { next, broken, saveable, streak } = status
  // Claimed so far: everything when today is done, the streak when it is at risk, else the days before today's.
  const claimedUpTo = next === null || broken ? streak : next - 1
  const reward = next === null ? null : config.calendar.rewards[next - 1]
  const gems = config.comeback.streakSaveGems
  // Recorded on the server's yes, not the tap. Starting again is a claim of day 1, so it counts as both.
  const claimDay = () => claim.mutate(undefined, {
    onError,
    onSuccess: () => {
      if (broken)
        telemetry.track('streak_restarted', { lost: streak })
      telemetry.track('streak_claimed', { day: broken || next === null ? 1 : next })
    },
  })
  const keepStreak = (via: 'pass' | 'gems') => keep.mutate(via, { onError, onSuccess: () => telemetry.track('streak_saved', { via, streak }) })

  return (
    <section className={`flex flex-col gap-2.5 bg-base-100 p-3 ${broken ? 'shadow-[inset_0_0_0_3px_var(--color-warning)]' : next !== null ? 'shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'shadow-[inset_0_0_0_2px_var(--color-slate)]'}`} aria-label="Login streak">
      <div className="flex items-baseline justify-between">
        <span className="pp-label">Login streak</span>
        <span className="text-sm text-muted">{broken ? `${streak}-day streak at risk` : `Day ${next ?? claimedUpTo} of ${CALENDAR_DAYS}`}</span>
      </div>
      {/* Two rows, four days then three, so each day has room: day 7, the big one, takes two places. */}
      <ol className="grid grid-cols-4 gap-1">
        {Array.from({ length: CALENDAR_DAYS }, (_, index) => {
          const day = index + 1
          const claimed = day <= claimedUpTo
          const current = !broken && day === next
          const last = day === CALENDAR_DAYS
          const tone = current
            ? 'bg-raised text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]'
            : claimed
              ? (broken ? 'bg-base-200 text-warning shadow-[inset_0_0_0_2px_var(--color-warning)]' : 'bg-base-200 text-success shadow-[inset_0_0_0_2px_var(--color-success)]')
              : last ? 'bg-base-200 shadow-[inset_0_0_0_2px_var(--color-warning)]' : 'bg-base-200 shadow-[inset_0_0_0_2px_var(--color-slate)]'
          return (
            <li key={day} className={`flex ${last ? 'col-span-2' : ''} ${compact ? 'min-h-12' : 'min-h-14'} flex-col items-center justify-between gap-0.5 px-1 py-1 text-center text-sm ${tone}`} aria-label={`Day ${day}${claimed ? (broken ? ', at risk' : ', claimed') : current ? ', ready' : ''}`}>
              <span className="font-bold">{`D${day}`}</span>
              <RewardText reward={config.calendar.rewards[index]} compact />
              <span aria-hidden="true">{claimed ? '✓' : ' '}</span>
            </li>
          )
        })}
      </ol>

      {broken
        ? (
            <div className="flex flex-col gap-2" aria-label="Keep your streak">
              <span>{saveable ? `You missed a day. Keep your ${streak}-day streak, or start again at day 1.` : 'You missed too many days to keep it: back to day 1.'}</span>
              {saveable
                ? (
                    <>
                      {state.idle.hasPass
                        ? <button type="button" data-sound="collect" className="btn btn-primary min-h-12" disabled={busy} onClick={() => keepStreak('pass')}>{`Keep my ${streak}-day streak · League Pass`}</button>
                        : <button type="button" className="btn btn-primary min-h-12" disabled={busy || state.idle.gems < gems} onClick={() => gemConfirm.ask({ gems, what: `keeping your ${streak}-day streak`, run: () => keepStreak('gems') })}>{`Keep my ${streak}-day streak · ${gems} gems`}</button>}
                      {state.idle.hasPass ? null : <AdRewardButton game={game} reward="streak" label={`Keep my ${streak}-day streak`} />}
                    </>
                  )
                : null}
              <button type="button" data-sound="collect" className={`btn min-h-11 ${saveable ? 'btn-ghost' : 'btn-primary'}`} data-hint="calendar-claim" disabled={busy} onClick={claimDay}>
                {`Start again: claim day 1 · ${rewardWords(config.calendar.rewards[0])}`}
              </button>
            </div>
          )
        : (
            <button type="button" data-sound="collect" className="btn btn-primary h-12 text-base" data-hint="calendar-claim" disabled={next === null || busy} onClick={claimDay}>
              {next === null || !reward ? `Claimed today. Day ${(streak % CALENDAR_DAYS) + 1} tomorrow.` : `Claim day ${next} · ${rewardWords(reward)}`}
            </button>
          )}
      {compact ? null : <span className="text-muted">{`One claim a day, and day 7 is three Star packs. Miss a day and it starts again, unless you keep it within ${config.comeback.streakSaveDays} days.`}</span>}
      {gemConfirm.dialog}
    </section>
  )
}
