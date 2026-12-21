import { NavLink, Outlet } from 'react-router'
import { JobBar } from '@/features/activity/JobBar'
import { UndoButton } from '@/features/activity/UndoButton'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/questions', label: 'Questions' },
  { to: '/duplicates', label: 'Duplicates' },
  { to: '/people', label: 'People' },
  { to: '/lists', label: 'Lists' },
  { to: '/matchdays', label: 'Matchdays' },
  { to: '/export', label: 'Export' },
  { to: '/history', label: 'History' },
]

/** Studio's frame: the sections down the side, and what is running and the undo along the top. */
export function Layout() {
  return (
    <div className="flex min-h-dvh">
      <nav aria-label="Studio" className="sticky top-0 flex h-dvh w-48 shrink-0 flex-col gap-1 border-r border-base-300 bg-base-200 p-3">
        <div className="mb-4 px-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-base-content/60">Undisclosed Fee</div>
          <div className="text-lg font-bold">Studio</div>
        </div>
        {NAV.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `rounded-field px-3 py-2 text-sm font-medium ${isActive ? 'bg-primary text-primary-content' : 'hover:bg-base-300'}`}
          >
            {item.label}
          </NavLink>
        ))}
        <div className="mt-auto px-2 text-xs text-base-content/50">Changes save as you make them. Nothing reaches the game until you export.</div>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-base-300 bg-base-100/95 px-5 py-2 backdrop-blur">
          <JobBar />
          <div className="ml-auto">
            <UndoButton />
          </div>
        </header>
        <main className="min-w-0 flex-1 p-5">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
