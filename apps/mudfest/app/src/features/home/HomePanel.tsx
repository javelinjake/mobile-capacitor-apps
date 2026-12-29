import type { Ref } from 'react'
import type { FestivalView } from '@/lib/game/festival'
import { isOver } from '@ld/mudfest-core'
import { Link } from 'react-router'
import { playSound, wakeSound } from '@/lib/audio'
import { festival } from '@/lib/game/game'
import { DAY_NAMES, FIELD_WORDS, timeWords } from '@/lib/words'

const LINKS = [['/fields', 'Fields'], ['/bands', 'Bands'], ['/settings', 'Settings']] as const

/** What the one big button says, and where that leaves you. */
function nextUp({ weekend, career }: FestivalView): { go: string, where: string } {
  if (!weekend)
    return { go: 'Start Friday', where: career.weekends > 0 ? 'A new weekend, and dry ground' : `${FIELD_WORDS[0].name}. £6,000. Three days` }
  const day = DAY_NAMES[weekend.day]
  const field = FIELD_WORDS[weekend.field].name
  if (isOver(weekend))
    return { go: 'See how it went', where: field }
  const at = { book: 'picking the bands', build: 'setting up', live: timeWords(weekend.t), night: 'the morning after' }[weekend.phase]
  return { go: `Carry on with ${day}`, where: `${field}, ${at}` }
}

/** The title, over Saturday night with no boards down. */
export function HomePanel({ view, topRef, bottomRef }: { view: FestivalView, topRef: Ref<HTMLElement>, bottomRef: Ref<HTMLDivElement> }) {
  const { go, where } = nextUp(view)
  return (
    <div className="mf-home pointer-events-none relative z-10 flex flex-1 flex-col justify-between">
      <header ref={topRef} className="px-5 text-center" style={{ paddingTop: 'calc(var(--safe-top) + 1.25rem)' }}>
        <h1 className="mf-title mf-logo text-primary">Mudfest</h1>
        <p className="mf-shadow mt-1 text-lg font-semibold">One field. Three days. Quite a lot of rain.</p>
      </header>
      <div ref={bottomRef} className="pointer-events-auto flex flex-col gap-3 px-5" style={{ paddingBottom: 'calc(var(--safe-bottom) + 1.25rem)' }}>
        <button
          type="button"
          className="btn btn-primary mf-big h-auto flex-col gap-0 py-3"
          onClick={() => {
            wakeSound()
            playSound('sent')
            festival.play()
          }}
        >
          <span className="mf-title text-3xl">{go}</span>
          <span className="text-base font-medium">{where}</span>
        </button>
        <nav className="grid grid-cols-3 gap-2" aria-label="More">
          {LINKS.map(([to, label]) => <Link key={to} to={to} className="btn min-h-12 border-0 bg-base-100/85 text-base">{label}</Link>)}
        </nav>
      </div>
    </div>
  )
}
