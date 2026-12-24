import type { Person, Result, Wedding } from '@ld/not-next-to-keith-core'
import type { JustSolved } from '@/lib/places'
import { currentStreak, FEUD_PAIRS, finishedSeating, isDaily, minutesAndSeconds, STORIES, weddingsSolved } from '@ld/not-next-to-keith-core'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { FacePicture } from '@/components/faces/Face'
import { Screen } from '@/components/Screen'
import { ShareButton } from '@/components/share/ShareButton'
import { BOARD } from '@/components/table/geometry'
import { TablePicture } from '@/components/table/TablePicture'
import { today } from '@/lib/clock'
import { FAMILY, familyPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { playSound } from '@/lib/sounds/sounds'
import { Confetti } from './Confetti'
import { useLeaveSolved } from './use-leave-solved'

/** Whose story moved on. */
function whoseNews(pieces: readonly string[]): Person | undefined {
  const story = Object.values(STORIES).find(({ pieces: all }) => all.some(piece => pieces.includes(piece.id)))
  return story && FEUD_PAIRS[story.id][0]
}

function Stat({ value, label }: { value: string, label: string }) {
  return (
    <div className="flex flex-1 flex-col-reverse items-center justify-end text-center">
      <dt className="max-w-28 text-[0.9375rem] leading-tight text-ink">{label}</dt>
      <dd className="ld-display text-3xl">{value}</dd>
    </div>
  )
}

interface SolvedScreenProps {
  wedding: Wedding
  result: Result
  /** Set when they have come straight from the table, and not back for another look. */
  justSolved: JustSolved | null
  onBack: () => void
}

/** The payoff: the finished table, a line from the family, and how it went. */
export function SolvedScreen({ wedding, result, justSolved, onBack }: SolvedScreenProps) {
  const save = useSave()
  const navigate = useNavigate()
  const isFresh = justSolved !== null
  const leave = useLeaveSolved(wedding.id, isFresh)
  const news = whoseNews(justSolved?.newPieces ?? [])
  const streak = currentStreak(save, today())
  const showsStreak = isDaily(wedding.id) && streak > 0
  const done = () => void leave(onBack)

  useEffect(() => {
    if (isFresh)
      playSound('cheer')
  }, [isFresh])

  return (
    <Screen onBack={done}>
      {isFresh ? <Confetti /> : null}
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}>
        <div
          role="img"
          aria-label="Everybody sitting down, and nobody arguing"
          className="mx-auto w-[min(100%,28rem,46dvh)] shrink-0 short:w-[40dvh]"
          style={{ aspectRatio: `${BOARD.width} / ${BOARD.height}` }}
        >
          <TablePicture wedding={wedding} seating={finishedSeating(wedding)} finished />
        </div>
        <div className="mt-1 flex flex-1 flex-col rounded-t-[1.75rem] bg-base-100 px-[1.125rem] pb-5 pt-5 text-base-content">
          <h1 className="ld-display text-center text-[2.125rem]">Nobody’s crying</h1>
          <div className="my-3.5 flex items-center gap-3">
            <FacePicture person={result.line.by} size={60} />
            <p className="text-[1.0625rem] leading-snug">{`“${result.line.says}”`}</p>
          </div>
          <dl className="flex border-y-2 border-base-300 py-3">
            <Stat value={minutesAndSeconds(result.seconds)} label="minutes" />
            <Stat value={String(result.keithMoves)} label={result.keithMoves === 1 ? 'time you moved Keith' : 'times you moved Keith'} />
            {showsStreak
              ? <Stat value={String(streak)} label={streak === 1 ? 'wedding running' : 'weddings running'} />
              : <Stat value={String(weddingsSolved(save))} label={weddingsSolved(save) === 1 ? 'wedding done' : 'weddings done'} />}
          </dl>
          <div className="mt-auto flex flex-col gap-2.5 pt-4">
            <ShareButton wedding={wedding} result={result} />
            <div className="flex gap-2.5">
              <button type="button" className="btn btn-neutral relative flex-1 whitespace-nowrap px-2" onClick={() => void leave(() => void navigate(news ? familyPlace(news) : FAMILY, { replace: true }))}>
                Family news
                {news ? <span className="badge badge-secondary badge-sm absolute -top-2 right-2 font-bold">New</span> : null}
              </button>
              <button type="button" className="btn btn-quiet flex-1" onClick={done}>Done</button>
            </div>
          </div>
        </div>
      </main>
    </Screen>
  )
}
