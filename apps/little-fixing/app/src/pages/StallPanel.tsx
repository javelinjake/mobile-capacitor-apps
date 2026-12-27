import type { Answer, Customer, Pitch, Save } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Spot } from '@/features/board/stall-words'
import type { Evening } from '@/game/evening'
import { copyKey, heardAbout, keepBack, onTheTableTonight, openPitch, pitchToday, pounds, saidOfTheFront, stallClosed, village, whoMinds } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { AtTheFront } from '@/features/board/AtTheFront'
import { LayingOut } from '@/features/board/LayingOut'
import { MovingPicture } from '@/features/board/MovingPicture'
import { PicturePage } from '@/features/board/PicturePage'
import { STALL } from '@/features/board/stall-size'
import { answersFor, asking, leftAtTheFront, mightBeAPresent, onTheTable, replying, SEEN, tableWords, tally, toChooseFrom, unsold } from '@/features/board/stall-words'
import { TimeTag } from '@/features/handheld/Status'

/** What you are looking at: what is going out, what goes at the front of it and what came of that, somebody asking, what they said to your answer, or the evening added up. */
type Step = 'laying-out' | 'front' | 'front-said' | 'asking' | 'said' | 'over'

/** With only the one sort of thing in the box there is nothing to choose, unless you had been keeping it, or it might be a present. */
const hasAChoice = (save: Save) => toChooseFrom(save).length > 1 || toChooseFrom(save).some(({ key, isOut }) => !isOut || mightBeAPresent(save, key))

/**
 * Saturday evening on the pier or on Pat’s step, or Wednesday in a lane down the line: what goes on the table, then three
 * to five people, one at a time, and four things you can say to them.
 */
export function StallPanel({ shown: { save }, style, play }: PageProps<'stall'>) {
  const [step, setStep] = useState<Step>(() => openPitch(save) && !play.stall.hasBegun(save) && hasAChoice(save) ? 'laying-out' : 'asking')
  const [evening, setEvening] = useState(() => step === 'laying-out' ? null : play.stall.tonight(save))
  const main = useRef<HTMLButtonElement>(null)
  // The button you pressed has gone, and whoever is not using a finger would be left nowhere.
  useEffect(() => {
    if (step === 'said' || step === 'front-said' || step === 'over')
      main.current?.focus()
  }, [step])

  const area = pitchToday(save)?.area ?? 'pier'
  if (step === 'laying-out') {
    const isNothingOut = toChooseFrom(save).every(({ isOut }) => !isOut)
    const openUp = () => {
      setEvening(play.stall.tonight(save))
      setStep(heardAbout(village, save) ? 'front' : 'asking')
    }
    return (
      <PicturePage
        name="stall"
        title="What’s going out?"
        style={style}
        onClose={play.closePage}
        picture={<Stall save={save} area={area} table={onTheTableTonight(save).sort()} />}
        note={isNothingOut ? 'One thing, at least. They’ll only look at the table.' : null}
        footer={(
          <>
            <button type="button" className="btn btn-outline px-3" onClick={play.closePage}>Not yet</button>
            <button type="button" className="btn btn-primary flex-1" disabled={isNothingOut} onClick={openUp}>Open up</button>
          </>
        )}
      >
        <LayingOut save={save} onChange={key => play.act(before => ({ save: keepBack(before, key), says: [] }), true)} />
      </PicturePage>
    )
  }

  if (!evening)
    return <Shut style={style} onClose={play.closePage} />

  if (step === 'front') {
    const choose = (key: string) => {
      setEvening(play.stall.withFront(save, key))
      setStep('front-said')
    }
    return (
      <PicturePage
        key="front"
        name="stall"
        title="What’s at the front?"
        style={style}
        onClose={play.closePage}
        picture={<Tonight save={save} evening={evening} at={0} step={step} area={area} />}
        footer={<button type="button" className="btn btn-outline flex-1" onClick={() => setStep('asking')}>Nothing special</button>}
      >
        <AtTheFront save={save} onChoose={choose} />
      </PicturePage>
    )
  }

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
    picture: <Tonight save={save} evening={evening} at={at} step={step} area={area} />,
  }

  if (step === 'front-said') {
    return (
      <PicturePage
        {...page}
        title={saidOfTheFront(village, save, evening.stall)}
        footer={<button ref={main} type="button" className="btn btn-primary flex-1" onClick={() => setStep('asking')}>Who’s first?</button>}
      >
        <p className="text-lg text-primary">{leftAtTheFront(save, evening)}</p>
      </PicturePage>
    )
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
  return (
    <PicturePage
      {...page}
      over={over}
      title={`“${says}”`}
      footer={(
        <div className="grid w-full grid-cols-2 gap-2">
          {answersFor(talker).map(({ says: answer, words, isNoUse }) => (
            <button key={answer} type="button" className="btn btn-primary px-1" disabled={isNoUse} onClick={() => say(answer)}>{words}</button>
          ))}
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

/** Only if the page is ever opened at the wrong time. The table itself says so first. */
function Shut({ style, onClose }: { style: PageParts['style'], onClose: () => void }) {
  return (
    <Panel title="Your stall" style={style} onClose={onClose} footer={<button type="button" className="btn btn-primary flex-1" onClick={onClose}>Close</button>}>
      <p className="text-lg">It has a day of its own, and hours of its own, and it needs something in the box.</p>
    </Panel>
  )
}

/** They hold it up while they ask. Once you have answered it is theirs, or back on the table. */
function Tonight({ save, evening, at, step, area }: { save: Save, evening: Evening, at: number, step: Step, area: Pitch['area'] }) {
  const customer = step === 'over' || step === 'front' || step === 'front-said' ? null : evening.people[at] ?? null
  const held = step === 'asking' && customer ? at : null
  const table = useMemo(() => onTheTable(evening, held), [evening, held])
  return <Stall save={save} area={area} table={table} customer={customer} holds={held === null ? null : copyKey(evening.stall.talkers[held]!)} />
}

function Stall({ save, area, table, customer = null, holds = null }: { save: Save, area: Pitch['area'], table: Spot[], customer?: Customer | null, holds?: string | null }) {
  // By what is on it, or a new list of the same things would paint it all again.
  const spots = JSON.stringify(table)
  const getPaint = useCallback(async () => {
    const { stallPictures } = await import('@/features/board/villages')
    return stallPictures[area]!({ save, table: JSON.parse(spots) as Spot[], customer, holds })
  }, [save, spots, customer, holds, area])
  return (
    <>
      <MovingPicture {...STALL} label={`${SEEN[area]} On the table: ${tableWords(table)}`} getPaint={getPaint} />
      <div className="lf-pictured-tags absolute inset-x-3 top-3 justify-between text-lg">
        <TimeTag save={save} />
        <span className="lf-tag px-3 py-1">{pounds(save.cash)}</span>
      </div>
    </>
  )
}
