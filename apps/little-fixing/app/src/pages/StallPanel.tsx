import type { Answer, Pitch, Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Evening } from '@/game/evening'
import { clockWords, dayName, fifthOff, hasStory, pitchToday, pounds, stallClosed, village, weekday, whoMinds } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { MovingPicture } from '@/features/board/MovingPicture'
import { PicturePage } from '@/features/board/PicturePage'
import { STALL } from '@/features/board/stall-size'
import { asking, onTheTable, replying, SEEN, tableWords, tally, unsold } from '@/features/board/stall-words'

/** What you are looking at: somebody asking, what they said to your answer, or the evening added up. */
type Step = 'asking' | 'said' | 'over'

/** Saturday evening on the pier, or Wednesday in a lane down the line: three or four people, one at a time, and three things you can say to them. */
export function StallPanel({ shown: { save }, style, play }: PageProps<'stall'>) {
  const [evening, setEvening] = useState(() => play.stall.tonight(save))
  const [step, setStep] = useState<Step>('asking')
  const main = useRef<HTMLButtonElement>(null)
  // The button you pressed has gone, and whoever is not using a finger would be left nowhere.
  useEffect(() => {
    if (step !== 'asking')
      main.current?.focus()
  }, [step])

  if (!evening)
    return <Shut style={style} onClose={play.closePage} />

  /** The last answer, or leaving it to whoever minds it, ends the evening: that is when it all goes in the save, and only then. */
  function goOn(next: Evening, to: Step) {
    play.stall.keep(next)
    setEvening(next)
    setStep(to)
    if (next.takings)
      play.act(before => stallClosed(village, before, next.stall, next.answers), true)
  }

  const at = step === 'said' ? evening.answers.length - 1 : evening.answers.length
  const talker = evening.stall.talkers[at]
  const customer = evening.people[at]
  const page = {
    name: 'stall' as const,
    isSpoken: true,
    style,
    onClose: play.closePage,
    picture: <Stall save={save} evening={evening} at={at} step={step} area={pitchToday(save)?.area ?? 'pier'} />,
  }

  if (step === 'over' || !talker || !customer)
    return <Over page={page} day={save.day} evening={evening} main={main} onClose={play.closePage} />

  const over = { left: customer.name, right: `${at + 1} of ${evening.people.length}` }
  if (step === 'said') {
    const { says, leaves } = replying(customer, talker, evening.answers[at]!)
    return (
      <PicturePage
        {...page}
        over={over}
        title={`“${says}”`}
        footer={(
          <button ref={main} type="button" className="btn btn-primary flex-1" onClick={() => setStep(evening.takings ? 'over' : 'asking')}>
            {evening.takings ? 'Add it all up' : 'Who’s next?'}
          </button>
        )}
      >
        <p className="text-lg text-primary">{leaves}</p>
      </PicturePage>
    )
  }

  const { says, does } = asking(customer, talker)
  const say = (answer: Answer) => goOn(play.stall.withAnswer(evening, save, answer), 'said')
  const isSomebodys = hasStory(village, talker.item)
  return (
    <PicturePage
      {...page}
      over={over}
      title={`“${says}”`}
      footer={(
        <div className="grid w-full grid-cols-2 gap-2">
          <button type="button" className="btn btn-primary px-2" onClick={() => say('ticket')}>{`Keep to ${pounds(talker.price)}`}</button>
          <button type="button" className="btn btn-primary px-2" onClick={() => say('fifth-off')}>{`Call it ${pounds(fifthOff(talker.price))}`}</button>
          <button type="button" className="btn btn-accent col-span-2 px-2" disabled={!isSomebodys} onClick={() => say('whose')}>
            {isSomebodys ? 'Tell them whose it was' : 'This was never anybody’s'}
          </button>
        </div>
      )}
    >
      <p className="text-lg">{does}</p>
      <div className="flex justify-between gap-2">
        <button type="button" className="lf-aside" onClick={play.closePage}>Back soon</button>
        <button type="button" className="lf-aside" onClick={() => goOn(play.stall.closed(evening, save), 'over')}>{`Leave it to ${whoMinds(save)}`}</button>
      </div>
    </PicturePage>
  )
}

type PageParts = Pick<Parameters<typeof PicturePage>[0], 'name' | 'isSpoken' | 'style' | 'onClose' | 'picture'>

/** What the evening came to, a line for everybody who stopped. */
function Over({ page, day, evening, main, onClose }: { page: PageParts, day: number, evening: Evening, main: React.RefObject<HTMLButtonElement | null>, onClose: () => void }) {
  const { sold, money } = evening.takings ?? { sold: 0, money: 0 }
  return (
    <PicturePage
      {...page}
      title={sold > 0 ? `${pounds(money)} in the tin.` : unsold(day).title}
      footer={<button ref={main} type="button" className="btn btn-primary flex-1" onClick={onClose}>Pack up</button>}
    >
      <p className="text-lg">{sold > 0 ? `${sold} sold. What’s left goes back in the box.` : unsold(day).words}</p>
      <ul aria-label="What sold" className="divide-y-2 divide-base-300 border-y-2 border-base-300 text-lg">
        {tally(evening).map(({ id, words, money: paid }) => (
          <li key={id} className="flex justify-between gap-3 py-1">
            <span>{words}</span>
            <span className="shrink-0">{paid}</span>
          </li>
        ))}
      </ul>
    </PicturePage>
  )
}

/** Only if the page is ever opened at the wrong time. The table on the pier says so itself. */
function Shut({ style, onClose }: { style: PageParts['style'], onClose: () => void }) {
  return (
    <Panel title="Your stall" style={style} onClose={onClose} footer={<button type="button" className="btn btn-primary flex-1" onClick={onClose}>Close</button>}>
      <p className="text-lg">It’s for Saturday evenings, from five until ten, with something in the box.</p>
    </Panel>
  )
}

/** They hold it up while they ask. Once you have answered it is theirs, or back on the table. */
function Stall({ save, evening, at, step, area }: { save: Save, evening: Evening, at: number, step: Step, area: Pitch['area'] }) {
  const customer = step === 'over' ? null : evening.people[at] ?? null
  const held = step === 'asking' && customer ? at : null
  const table = useMemo(() => onTheTable(evening, held), [evening, held])
  const holds = held === null ? null : evening.stall.talkers[held]!.item
  const getPaint = useCallback(async () => {
    const { stallPictures } = await import('@/features/board/villages')
    return stallPictures[area]!({ save, table, customer, holds })
  }, [save, table, customer, holds, area])
  return (
    <>
      <MovingPicture {...STALL} label={`${SEEN[area]} On the table: ${tableWords(table)}`} getPaint={getPaint} />
      <div className="lf-pictured-tags absolute inset-x-3 top-3 justify-between text-lg">
        <span className="lf-tag px-3 py-1">{`${weekday(save.day)} ${clockWords(save.minute)}`}</span>
        <span className="lf-tag px-3 py-1">{pounds(save.cash)}</span>
      </div>
    </>
  )
}
