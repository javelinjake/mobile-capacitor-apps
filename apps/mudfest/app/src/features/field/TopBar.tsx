import type { ReactNode } from 'react'
import type { FestivalView } from '@/lib/game/festival'
import { IconButton } from '@ld/ui'
import { useNavigate } from 'react-router'
import { festival } from '@/lib/game/game'
import { cash, DAY_NAMES, forecastWords } from '@/lib/words'

/** Home, what day it is, how much is in the tin, and whatever else the screen wants up there. */
export function TopBar({ view, title, about, end, children }: { view: FestivalView, title?: string, about?: string, end?: ReactNode, children?: ReactNode }) {
  const navigate = useNavigate()
  const { weekend } = view
  if (!weekend)
    return null
  return (
    <header className="mf-top flex flex-col gap-2 px-3 pb-3" style={{ paddingTop: 'calc(var(--safe-top) + 0.5rem)' }}>
      <div className="flex items-center gap-2">
        <IconButton icon="home" label="Home" className="btn-neutral" onClick={() => festival.goHome()} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-tight font-bold">{title ?? DAY_NAMES[weekend.day]}</p>
          <p className="line-clamp-2 text-sm leading-tight text-base-content/80">{about ?? forecastWords(weekend.day)}</p>
        </div>
        <span className="mf-money rounded-field bg-base-100 px-2.5 py-1.5 text-lg font-bold text-primary" data-testid="money">{cash(weekend.money)}</span>
        {end ?? <IconButton icon="settings" label="Settings" className="btn-neutral" onClick={() => void navigate('/settings')} />}
      </div>
      {children}
    </header>
  )
}
