import type { Gift, Puzzle, PuzzleKind, SkillId } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Bench } from '@/features/bench/skill-page'
import { COME_BACK, everDone, find, handedIn, hasDone, inTheLid, isWorkedOut, leftInTheTin, OPENING, puzzlesDone, underThePuzzle, village, wordsFor } from '@ld/little-fixing-core'
import { useEffect, useState } from 'react'
import { Panel } from '@/components/Panel'
import { SKILL_PAGES } from '@/features/bench/skill-pages'
import { forTheBench, isOpen, openTin, putTheLidOn } from '@/features/bench/tin'
import { haptics } from '@/lib/feedback'
import { todayInLondon } from '@/lib/london'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'
import { iconUrl } from '@/world/art/icons'

/** Which of the pages at the bench each kind is played on. */
const PLAYED_ON = { plate: 'plate', gears: 'gears', drawing: 'shape' } as const satisfies Record<PuzzleKind, SkillId>

/**
 * The tin on the bench in your room, with one puzzle in it for each real day. Which day that is was settled as the page
 * opened: with midnight in the middle of it, you finish the one you began.
 */
export function DailyPanel(props: PageProps<'daily'>) {
  const { shown: { save }, style, play } = props
  const [date] = useState(todayInLondon)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(() => isOpen(date) ? openTin(date) : null)
  /** What was under it, once it has been done with this page open. */
  const [found, setFound] = useState<{ done: string, gift: Gift } | null>(null)
  const isDone = hasDone(save, date)

  // After the page is up, because an old phone takes a moment over it.
  useEffect(() => {
    if (isDone || puzzle)
      return
    const soon = setTimeout(() => setPuzzle(openTin(date)), 30)
    return () => clearTimeout(soon)
  }, [date, isDone, puzzle])

  if (isDone || found)
    return <DoneToday {...props} date={date} count={puzzlesDone(save)} found={found} />
  if (!puzzle)
    return <Panel title="The puzzle tin" style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-outline flex-1" onClick={play.closePage}>Not now</button>}><p role="status" className="text-lg">{OPENING}</p></Panel>
  return (
    <Playing
      {...props}
      puzzle={puzzle}
      onDone={(done) => {
        setFound({ done, gift: leftInTheTin(puzzlesDone(save) + 1) })
      }}
    />
  )
}

function Playing({ puzzle, onDone, shown: { save }, style, play }: PageProps<'daily'> & { puzzle: Puzzle, onDone: (done: string) => void }) {
  const isCalm = useCalm()
  // For the pages that ask what is being mended. Nothing is, and none of it is ever shown.
  const [start] = useState(() => ({ village, save, part: find(village, 'gate-handle') }))
  const [todays] = useState(() => forTheBench(puzzle, (work) => {
    if (!isWorkedOut(work))
      return
    putTheLidOn()
    sound.play('neat')
    haptics.buzz('success')
    onDone(wordsFor(puzzle).done)
    play.act(before => handedIn(village, before, puzzle.date, work), true)
  }))
  const SkillPage = SKILL_PAGES[PLAYED_ON[puzzle.kind]]
  const bench: Bench = {
    puzzle: todays,
    start,
    plastic: null,
    save,
    knack: 'learning',
    isCalm,
    finish: () => {},
    finishPlate: () => {},
    usualWay: null,
    notNow: play.closePage,
    play,
    style,
  }
  return <SkillPage bench={bench} />
}

function DoneToday({ date, count, found, style, play }: PageProps<'daily'> & { date: string, count: number, found: { done: string, gift: Gift } | null }) {
  const gifts = found ? underThePuzzle(found.gift) : []
  const icons = [...found?.gift.finish ? [`spool-${found.gift.finish}`] : [], ...found?.gift.hasTin ? ['odd-tin'] : []]
  return (
    <Panel title="The puzzle tin" style={style} onClose={play.closePage} footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Put the lid on</button>}>
      <div className="lf-tin" role="status">
        {found ? <p>{found.done}</p> : null}
        <p className="text-3xl leading-tight text-primary">{everDone(count)}</p>
        {gifts.map((words, index) => (
          <p key={words} className="lf-under">
            <img src={iconUrl(icons[index]!)} alt="" width={42} height={42} />
            <span>{words}</span>
          </p>
        ))}
        <p className="lf-lid">{inTheLid(date)}</p>
        <p>{COME_BACK}</p>
      </div>
    </Panel>
  )
}
