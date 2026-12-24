import type { Term } from '@ld/any-other-business-core'
import { echoOf, MOTIONS } from '@ld/any-other-business-core'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { EchoPicture } from '@/components/pictures/echo-pictures'
import { Screen, ScreenFoot } from '@/components/Screen'
import { ShareButton } from '@/components/ShareButton'
import { TITLE } from '@/lib/places'
import { turnThePage } from '@/lib/play'
import { MASTHEAD, PRICE, wordsOfEcho } from '@/lib/share/front-page'
import { playSound } from '@/lib/sounds/sounds'

function SmallStory({ title, text }: { title: string, text: string }) {
  return (
    <section>
      <h3 className="text-lg font-extrabold leading-tight">{title}</h3>
      <p className="mt-1 text-base leading-snug">{text}</p>
    </section>
  )
}

/** Three times a year, whatever moved a meter most makes the front page. */
export function EchoScreen({ term }: { term: Term }) {
  const navigate = useNavigate()
  const picture = useRef<SVGSVGElement>(null)
  const echo = echoOf(MOTIONS, term)
  const words = wordsOfEcho(echo)

  useEffect(() => playSound('doormat'), [])

  return (
    <Screen onBack={() => void navigate(TITLE)}>
      <main tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-5" style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
        <article className="echo-lands sheet-edge -rotate-[0.6deg] bg-newsprint px-[1.125rem] py-3.5 text-ink">
          <header className="text-center">
            <p className="flex justify-between gap-3 text-sm font-semibold">
              <span>{echo.month}</span>
              <span>{PRICE}</span>
            </p>
            <p className="mt-1.5 whitespace-nowrap border-y-4 border-ink pb-1 pt-2.5 font-display text-[clamp(1.75rem,9.4vw,2.3rem)] leading-none">{MASTHEAD}</p>
          </header>
          <h1 className="mb-2.5 mt-3.5 text-balance text-[clamp(1.75rem,9vw,2.375rem)] font-extrabold leading-[1.03] tracking-tight short:text-[1.75rem]">{echo.headline}</h1>
          <EchoPicture ref={picture} picture={echo.picture} who={echo.regular} className="h-auto w-full grayscale" />
          <p className="mt-3 text-base leading-snug">{echo.story}</p>
          <div className="mt-3.5 grid grid-cols-2 gap-[1.125rem] border-t-2 border-ink pt-3">
            {words.small.map(story => <SmallStory key={story.title} {...story} />)}
          </div>
        </article>
      </main>
      <ScreenFoot>
        <ShareButton words={words} picture={picture} className="btn-secondary min-h-[3.75rem]" />
        <button type="button" className="btn btn-primary btn-main flex-1 whitespace-nowrap px-2" onClick={turnThePage}>{`On to ${echo.nextMonth}`}</button>
      </ScreenFoot>
    </Screen>
  )
}
