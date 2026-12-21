import { AppBar, ScreenContent } from '@ld/mobile-ui'
import { Link, useNavigate } from 'react-router'
import { libraryProgrammes, supportedDays } from '@/lib/workout/library-programmes'
import { goalLabel, kitLabel, levelLabel } from '@/lib/workout/profile'
import { daysLabel } from '@/lib/workout/setup'

export function LibraryPage() {
  const navigate = useNavigate()
  return (
    <>
      <AppBar title="Programme library" onHome={() => navigate('/')} onBack={() => navigate(-1)} />
      <ScreenContent>
        <h1 className="headline">
          Ready-made plans.
          {' '}
          <span>Fitted to your week and kit.</span>
        </h1>
        <p className="mb-4 text-sm">Each programme fixes its days and movements. You choose the weekdays, swap exercises for the kit you have, and the app works out the weights.</p>
        <ul className="grid gap-4">
          {libraryProgrammes.map(p => (
            <li key={p.id}>
              <Link to={`/library/${p.id}`} className="drawing-frame block border border-base-300 bg-base-100">
                <div className="title-strip measure">
                  <span>{p.levels.map(l => levelLabel[l]).join(' · ')}</span>
                  <span>{kitLabel[p.kit]}</span>
                </div>
                <div className="p-4">
                  <h2 className="text-xl font-bold">{p.name}</h2>
                  <p className="mt-1 text-sm">{p.summary}</p>
                  <p className="measure mt-2">{`${daysLabel(supportedDays(p))} · ${p.weeks} weeks · ${p.goals.map(g => goalLabel[g]).join(', ')}`}</p>
                  {!p.reviewed && <p className="measure mt-1 text-warning-content">Draft · awaiting coach review</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </ScreenContent>
    </>
  )
}
