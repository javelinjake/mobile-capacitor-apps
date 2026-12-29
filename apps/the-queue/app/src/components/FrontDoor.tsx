import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { SETTINGS } from '@/lib/places'
import { SettingsIcon } from './icons'
import { Door, Person } from './Person'
import { RoundButton, Screen } from './Screen'

/** Where the three who were here first stand, and the door. The fourth is you. */
const THREE = { door: 80, people: [168, 226, 284] }
const FOUR = { door: 68, people: [152, 206, 260] }
const YOU = 338

/** The very first screen, and the very last: the name, the door, and who's outside it. */
export function FrontDoor({ withYou = false, label, line, answer, after, children }: { withYou?: boolean, label: string, line: string, answer: string, after?: string, children: ReactNode }) {
  const navigate = useNavigate()
  const { door, people } = withYou ? FOUR : THREE
  return (
    <Screen>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain">
        <header className="z-10 flex shrink-0 items-start justify-between pl-5.5 pr-4" style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}>
          <h1 className="pt-4 text-[3.875rem] font-black leading-[.88] tracking-[-0.045em] short:pt-1 short:text-5xl">
            The
            <br />
            Queue
          </h1>
          <RoundButton label="Settings" onPress={() => void navigate(SETTINGS)}><SettingsIcon /></RoundButton>
        </header>
        <div className="relative min-h-56 flex-1">
          <svg viewBox="0 0 390 260" className="absolute inset-x-0 bottom-0 block w-full overflow-visible" role="img" aria-label={label}>
            <path d="M-400 190H790" className="stroke-ink" strokeWidth="7" />
            <Door x={door} y={187} scale={1.55} />
            <Person x={people[0]} y={187} scale={1.6} />
            <Person x={people[1]} y={187} scale={1.6} look="bag" />
            <Person x={people[2]} y={187} scale={1.6} look="hat" />
            {withYou
              ? (
                  <>
                    <Person x={YOU} y={187} scale={1.6} look="apron" />
                    <text x={YOU} y="58" textAnchor="middle" className="fill-ink text-[1.3125rem] font-black">You</text>
                    <path d={`M${YOU} 66V84M${YOU - 8} 77l8 8 8-8`} className="fill-none stroke-ink" strokeWidth="4" />
                  </>
                )
              : null}
          </svg>
        </div>
        <div className={`z-10 flex shrink-0 flex-col px-5 ${withYou ? 'pb-[max(1rem,2.6dvh)]' : 'pb-[max(1rem,3.8dvh)]'}`}>
          <p className="px-1 pt-6.5 text-2xl short:pt-3 font-extrabold leading-[1.2] tracking-[-0.02em]">{line}</p>
          <p className="px-1 pt-2 text-xl font-medium leading-[1.35]">{answer}</p>
          {after ? <p className="px-1 pt-2 text-xl font-medium leading-[1.35] text-balance">{after}</p> : null}
          {children}
        </div>
      </main>
    </Screen>
  )
}
