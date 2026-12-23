import type { FixtureResult, GameResponse } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import type { Todo } from '../../lib/todo'
import { BottomSheet } from '@ld/mobile-ui'
import { dayIndex, streakStatus } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { markHintTapped } from '@/hooks/use-hint-settings'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useHomeView } from '../../lib/home-view'
import { questNow } from '../../lib/quests'
import { rewardWords } from '../../lib/reward-words'
import { useTodo } from '../../lib/use-todo'
import { useGameAction } from '../../mutations/use-game-action'
import { useGameConfig } from '../../queries/use-game'
import { StreakStrip } from '../StreakStrip'

/** Rows shown before "Show all": the list is the same height every visit, and the match and the tiles stay in reach. */
const SHOWN = 4
/** A claimed row says so for this long before it goes, so a second tap does not land on the row that moves up. */
const CLAIMED_MS = 1400

const ROW = 'flex min-h-14 items-center gap-3 px-3 py-1.5'
const BUTTON = 'btn btn-outline btn-sm min-h-11 w-22 shrink-0 px-1 text-base'

function RowText({ todo }: { todo: Todo }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col text-left">
      <span className="truncate font-semibold">{todo.title}</span>
      <span className="truncate text-sm text-muted">{todo.detail}</span>
    </span>
  )
}

/** The claims a row makes itself: each runs its action, and says what it did with the row. */
function useClaims(game: GameResponse, onClaimed: (key: string, detail: string) => void) {
  const config = useGameConfig()
  const toast = useToast()
  const navigate = useNavigate()
  const { state } = game.club
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const streak = useGameAction(() => gameApi.claimCalendar())
  const freePack = useGameAction(() => gameApi.claimFreePack())
  const gift = useGameAction(() => gameApi.claimAccountBonus())
  const quest = useGameAction((stepId: string) => gameApi.claimQuest(stepId))

  const run = (todo: Todo) => {
    if (todo.claim === 'streak') {
      const { next } = streakStatus(state.calendar, dayIndex(game.now, config), config)
      streak.mutate(undefined, {
        onError,
        onSuccess: () => {
          telemetry.track('streak_claimed', { day: next ?? 1 })
          onClaimed(todo.key, `Claimed: ${rewardWords(config.calendar.rewards[(next ?? 1) - 1])}`)
        },
      })
    }
    else if (todo.claim === 'freePack') {
      freePack.mutate(undefined, { onError, onSuccess: () => void navigate('/packs?open=1') })
    }
    else if (todo.claim === 'gift') {
      gift.mutate(undefined, {
        onError,
        onSuccess: () => {
          if (!config.onboarding.accountBonus.some(reward => reward.kind === 'starPacks' && reward.amount > 0))
            return onClaimed(todo.key, 'It is in your club')
          toast.push('Gift opened. Your Star pack is next.', 'success')
          void navigate('/packs?open=star')
        },
      })
    }
    else if (todo.claim === 'quest') {
      const now = questNow(game, config)
      if (!now)
        return
      quest.mutate(now.step.id, {
        onError,
        onSuccess: (result) => {
          telemetry.track('quest_step_claimed', { step: now.step.id, index: now.index })
          const paid = `Claimed: ${result.rewards.map(rewardWords).join(', ')}`
          toast.push(paid, 'success')
          onClaimed(todo.key, paid)
        },
      })
    }
  }
  return { run, busy: streak.isPending || freePack.isPending || gift.isPending || quest.isPending }
}

/**
 * The club screen's one list of what to do now, the most pressing first, four at a time with the rest behind "Show all".
 * A row is one tap: a reward is claimed in place, anything else opens where it is done. The buttons are quiet, as the
 * order already says what comes first.
 */
export function TodoList({ game, last, questCard, streakCard }: { game: GameResponse, last?: FixtureResult, questCard?: boolean, streakCard?: boolean }) {
  const { todos, ready } = useTodo(game, { last, questCard, streakCard })
  const { allTodos, setAllTodos } = useHomeView()
  const [streakOpen, setStreakOpen] = useState(false)
  // The row just claimed, kept in its place for a moment with what it paid.
  const [claimed, setClaimed] = useState<{ at: number, todo: Todo } | null>(null)
  useEffect(() => {
    if (!claimed)
      return
    const timer = setTimeout(() => setClaimed(null), CLAIMED_MS)
    return () => clearTimeout(timer)
  }, [claimed])
  const { run, busy } = useClaims(game, (key, detail) => {
    const at = todos.findIndex(todo => todo.key === key)
    if (at >= 0)
      setClaimed({ at, todo: { ...todos[at], detail } })
  })

  const waiting = claimed ? todos.filter(todo => todo.key !== claimed.todo.key) : todos
  const list = claimed ? [...waiting.slice(0, claimed.at), claimed.todo, ...waiting.slice(claimed.at)] : waiting
  const more = list.length > SHOWN
  const shown = allTodos ? list : list.slice(0, SHOWN)

  const row = (todo: Todo): ReactNode => {
    if (claimed && todo.key === claimed.todo.key) {
      return (
        <div className={ROW} role="status">
          <RowText todo={todo} />
          <span className="flex min-h-11 w-22 shrink-0 items-center justify-center text-success">✓</span>
        </div>
      )
    }
    if (todo.to) {
      return (
        <Link to={todo.to} className={ROW} onClick={() => todo.isNew && markHintTapped(todo.isNew)}>
          <RowText todo={todo} />
          <span className={BUTTON} aria-hidden="true">{todo.button}</span>
        </Link>
      )
    }
    // A broken streak has a choice to make, so both the row and its button open the seven days.
    const streak = todo.claim === 'streak'
    const choice = streak && todo.button !== 'Claim'
    return (
      <div className={ROW}>
        {streak
          ? <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center" onClick={() => setStreakOpen(true)}><RowText todo={todo} /></button>
          : <RowText todo={todo} />}
        <button
          type="button"
          data-sound="collect"
          data-hint={streak ? 'calendar-claim' : todo.claim === 'quest' ? 'quest-claim' : undefined}
          className={BUTTON}
          aria-label={`${todo.button}: ${todo.title}`}
          disabled={busy}
          onClick={() => (choice ? setStreakOpen(true) : run(todo))}
        >
          {todo.button}
        </button>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-1.5" aria-label="To do">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <span className="pp-label">To do</span>
        {more
          ? (
              <button type="button" className="-my-2.5 flex min-h-11 items-center pl-4 text-sm text-accent" aria-expanded={allTodos} onClick={() => setAllTodos(!allTodos)}>
                {allTodos ? 'Show fewer' : `Show all ${list.length}`}
              </button>
            )
          : null}
      </div>
      {shown.length > 0
        ? (
            <ul className="flex flex-col bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)] [&>li+li]:border-t-2 [&>li+li]:border-slate">
              {shown.map(todo => <li key={todo.key}>{row(todo)}</li>)}
            </ul>
          )
        : <span className="flex min-h-14 items-center bg-base-100 px-3 text-muted shadow-[inset_0_0_0_2px_var(--color-slate)]">{ready ? 'Nothing more to do now. What comes next is under Coming up.' : 'Looking for what is ready…'}</span>}
      <BottomSheet open={streakOpen} title="Login streak" onClose={() => setStreakOpen(false)}>
        <StreakStrip game={game} />
      </BottomSheet>
    </section>
  )
}
