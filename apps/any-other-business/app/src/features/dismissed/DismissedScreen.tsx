import type { Term } from '@ld/any-other-business-core'
import { canStand, ending, ENDING_IDS, monthsInTheChair } from '@ld/any-other-business-core'
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { EndingPicture } from '@/components/pictures/endings'
import { Screen, ScreenFoot } from '@/components/Screen'
import { ShareButton } from '@/components/ShareButton'
import { Stamp } from '@/components/Stamp'
import { BALLOT, ENDINGS_PAGE, TITLE } from '@/lib/places'
import { startTerm } from '@/lib/play'
import { useSave } from '@/lib/save/game'
import { leftBehind, wordsOfEnding } from '@/lib/share/front-page'
import { counted } from '@/lib/words'

function Fact({ name, value }: { name: string, value: string }) {
  return (
    <div>
      <dt className="text-base leading-snug text-pencil">{name}</dt>
      <dd className="text-xl font-extrabold leading-tight">{value}</dd>
    </div>
  )
}

/** How it ended. “Stand again” goes to the ballot paper once the free term has been used. */
export function DismissedScreen({ term }: { term: Term }) {
  const save = useSave()
  const navigate = useNavigate()
  const picture = useRef<SVGSVGElement>(null)
  const how = ending(term.ending!)

  function standAgain() {
    if (canStand(save))
      startTerm()
    else
      void navigate(BALLOT)
  }

  return (
    <Screen background="bg-paper" onBack={() => void navigate(TITLE)}>
      <main tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain text-ink">
        <div className="relative">
          <EndingPicture ref={picture} id={how.id} className="h-[min(22rem,42vh)] short:h-[34vh] w-full" />
          <h2 className="ld-pop absolute -bottom-5 right-5"><Stamp className="-rotate-[6deg]">{how.stamp}</Stamp></h2>
        </div>
        <div className="px-[1.375rem] pb-3 pt-9">
          <h1 className="text-balance font-display text-[2rem] leading-[1.12] short:text-[1.75rem]">{how.title}</h1>
          <p className="mt-3 text-lg leading-[1.42]">{how.text}</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            <Fact name="In the chair" value={counted(monthsInTheChair(term.count), 'month')} />
            <Fact name="Best so far" value={counted(save.bestMonths, 'month')} />
            <Fact name={term.endingIsNew ? 'New ending' : 'Endings found'} value={`${save.endings.length} of ${ENDING_IDS.length}`} />
            <Fact name="Left behind" value={leftBehind(term)} />
          </dl>
        </div>
      </main>
      <ScreenFoot className="flex-col">
        <button type="button" className="btn btn-accent btn-main" onClick={standAgain}>Stand again</button>
        <div className="grid grid-cols-2 gap-2.5">
          <ShareButton words={wordsOfEnding(how, term)} picture={picture} className="btn-pale" />
          <button type="button" className="btn btn-pale" onClick={() => void navigate(ENDINGS_PAGE)}>Endings</button>
        </div>
      </ScreenFoot>
    </Screen>
  )
}
