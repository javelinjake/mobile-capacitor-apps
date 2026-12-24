import { AppBar, IntroSteps, SwitchRow, WelcomeSettings } from '@ld/mobile-ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { haptics } from '@/lib/feedback/haptics'
import { welcome } from '@/lib/first-run'

const STEPS = [
  { id: 'log', title: 'Log a set. Put the phone down.', body: <p>Pick an exercise, enter what you did, press Log. Rest starts by itself, and every set is saved as you go.</p> },
  { id: 'plan', title: 'Follow a plan, or don’t.', body: <p>Start empty, write your own programme, or take one from the library. A programme suggests your next weight, and you can always change it.</p> },
  { id: 'yours', title: 'It stays on this phone.', body: <p>No account and no signal needed. If you lose the phone you lose the record, so keep a backup now and then. It’s in Settings.</p> },
]

/** Before Today on a new phone: three cards, then three switches already set. From Settings, only the cards. */
export function WelcomePage() {
  const [seen, markSeen] = welcome.useSeen()
  const [again] = useState(seen)
  const [choosing, setChoosing] = useState(false)
  const [vibration, setVibration] = haptics.useSetting()
  const { library, commit } = useWorkout()
  const navigate = useNavigate()
  const { settings } = library
  const save = (patch: Partial<typeof settings>) => void commit({ kind: 'settings', settings: { ...settings, ...patch } }, library.revision)

  function done() {
    markSeen()
    navigate(again ? '/settings' : '/', { replace: true })
  }

  return (
    <>
      <AppBar title={again ? 'How Gym works' : 'Welcome to Gym'} onHome={again ? () => navigate('/') : undefined} onBack={again ? () => navigate('/settings') : undefined} />
      {choosing
        ? (
            <WelcomeSettings title="Before you start" intro="Three choices for this phone." doneLabel="Start training" listClassName="flex flex-col divide-y divide-base-300 border border-base-300 bg-base-100" onDone={done}>
              <SwitchRow label="Vibration" description="A light tap when you press a button." checked={vibration} onChange={setVibration} />
              <SwitchRow label="Show the bar" description="Plates for each side on barbell lifts." checked={settings.showBar} onChange={showBar => save({ showBar })} />
              <SwitchRow label="Keep the screen on" description="During a workout. Uses more battery." checked={settings.keepAwake} onChange={keepAwake => save({ keepAwake })} />
            </WelcomeSettings>
          )
        : <IntroSteps label="How Gym works" steps={STEPS} doneLabel={again ? 'Got it' : 'Next'} onDone={again ? done : () => setChoosing(true)} />}
    </>
  )
}
