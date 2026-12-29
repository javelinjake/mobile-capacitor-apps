import { useState } from 'react'
import { Link } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'

const TABS = [
  {
    id: 'build',
    label: 'Build',
    lines: [
      'Pick a piece from the tray. It jumps to a place on the car where it fits.',
      'Touch the car where you want it, or nudge it with the arrows. Then press Place.',
      'You can also pull a piece out of the tray and drop it on the car.',
      'Both sides puts a matching piece on the other side at the same time.',
      'Tap a piece on the car to pick it up, turn it, colour it or take it off.',
      'Built a car from real bricks? From a photo, in the starter list, makes it here.',
      'More studs hold a piece better. A tall, heavy piece on two studs is the first to go in a crash.',
    ],
  },
  {
    id: 'drive',
    label: 'Drive',
    lines: [
      'Hold the arrows on one side to steer, and Go and Brake on the other.',
      'Hold Slide in a corner to swing the back of the car round. Let go to grip again.',
      'In a race, follow the arrows on the floor. The yellow arrow shows the next gate.',
      'Stuck or upside down? Press Reset. A run with a reset is practice only.',
      'Steering help makes turning gentler at speed. You still do the driving.',
    ],
  },
  {
    id: 'crash',
    label: 'Crashes',
    lines: [
      'Hit something hard and pieces come off. Drive on with what is left, or press Reset to put it back together.',
      'The biggest crash or jump is shown again in slow motion from three sides. Skip ends it.',
      'The Crash Test and Drop Test in the garage find out how strong your car is.',
      'Challenges with no motor are won by a car that rolls well: thin wheels, some weight, and little to catch the air.',
    ],
  },
  {
    id: 'cameras',
    label: 'Cameras',
    lines: [
      'Chase follows from behind. Close is lower. High sees more.',
      'Smart picks a view when the road is calm. Lock stops it changing.',
      'Steering is always from the car, whichever view you use.',
      'On a phone that struggles, simpler graphics come on by themselves. You can choose in Settings.',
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
            <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className="btn-nav !min-h-14 w-28">{item.label}</button>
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
