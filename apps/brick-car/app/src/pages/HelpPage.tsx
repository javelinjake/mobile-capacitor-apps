import { useState } from 'react'
import { Link } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'

const TABS = [
  {
    id: 'build',
    label: 'Build',
    lines: [
      'Pick a piece from the tray at the bottom.',
      'Tap a glowing spot to put it there. Use the arrows if spots are stacked.',
      'Rotate turns the piece. Colour paints it. Delete takes it off.',
      'Tap a wheel to change both wheels of that axle at once.',
      'Easy builds the quick way. Free lets you move, copy and choose which wheels drive.',
    ],
  },
  {
    id: 'drive',
    label: 'Drive',
    lines: [
      'Hold the arrows on one side to steer, and Go and Brake on the other.',
      'You can hold them all at once. Let go and the car coasts.',
      'Stuck or upside down? Press Reset. A run with a reset is practice only.',
      'Steering help makes turning gentler at speed. You still do the driving.',
    ],
  },
  {
    id: 'cameras',
    label: 'Cameras',
    lines: [
      'Chase follows from behind. Close is lower. High sees more.',
      'Smart picks a view when the road is calm. Lock stops it changing.',
      'Steering is always from the car, whichever view you use.',
    ],
  },
]

export default function HelpPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('build')
  const current = TABS.find(item => item.id === tab)!
  return (
    <main className="studs-bg flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader title="Help" back="/settings" />
      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-2">
        <div className="flex flex-col gap-2" role="tablist" aria-label="Help topics">
          {TABS.map(item => (
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={`btn-nav !min-h-14 w-28 ${tab === item.id ? '!bg-secondary !text-secondary-content' : ''}`}>{item.label}</button>
          ))}
        </div>
        <div className="panel min-w-0 flex-1 overflow-y-auto p-4" role="tabpanel">
          <ul className="flex list-disc flex-col gap-2 pl-5 text-lg font-bold leading-snug">
            {current.lines.map(line => <li key={line}>{line}</li>)}
          </ul>
        </div>
      </div>
      <div className="flex justify-end p-3"><Link to="/" className="btn-go">Got it »</Link></div>
    </main>
  )
}
